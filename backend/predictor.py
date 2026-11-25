import re
from pathlib import Path
from typing import Any, Literal

import joblib

from preprocessing import analyze_text

PredictionLabel = Literal["aman", "spam", "hate_speech"]
VALID_LABELS: tuple[PredictionLabel, ...] = ("aman", "spam", "hate_speech")
MODEL_PATH = Path(__file__).resolve().parent / "models" / "model_pipeline.joblib"

SPAM_PATTERNS: tuple[re.Pattern[str], ...] = (
    re.compile(r"(https?://\S+|www\.\S+|wa\.me/\S+|bit\.ly/\S+)", re.IGNORECASE),
    re.compile(
        r"\b(promo|diskon|murah|order|pesan|beli|sedia|ampuh|peninggi|pelangsing|"
        r"pemutih|slot|gacor|maxwin|jackpot|judi|togel|pinjol|cair|cek ig|"
        r"cek profil|klik link|hubungi|whatsapp|dm sekarang)\b",
        re.IGNORECASE,
    ),
)

HATE_SPEECH_KEYWORDS: set[str] = {
    "penipu",
    "anjing",
    "anjir",
    "babi",
    "bangsat",
    "goblok",
    "tolol",
    "bodoh",
    "idiot",
    "brengsek",
    "bajingan",
    "keparat",
    "sampah",
    "munafik",
    "pecundang",
    "sialan",
    "kurang ajar",
    "otak udang",
    "penghianat",
    "pengkhianat",
    "maling",
    "koruptor",
    "hoax",
    "bacot",
    "tai",
}


class NusaGuardPredictor:
    """Loads the trained joblib pipeline or falls back to rule-based heuristics."""

    def __init__(self, model_path: Path = MODEL_PATH) -> None:
        self.model_path = model_path
        self.model: Any = None
        self.model_loaded = False
        self.mode = "fallback_rule_based"
        self._load_model()

    def _load_model(self) -> None:
        if self.model_path.exists():
            self.model = joblib.load(self.model_path)
            self.model_loaded = True
            self.mode = "ml_model"

    def predict(self, raw_text: str) -> dict[str, Any]:
        """Run text preprocessing and return classification label, probabilities, and explanation."""
        analysis = analyze_text(raw_text)
        cleaned = str(analysis["clean_text"])

        if self.model_loaded and self.model is not None:
            result = self._predict_with_model(raw_text, cleaned)
        else:
            result = self._predict_with_fallback(raw_text, cleaned)

        sorted_probs = sorted(result["probabilities"].values(), reverse=True)
        margin = (
            round(sorted_probs[0] - sorted_probs[1], 4)
            if len(sorted_probs) >= 2
            else 1.0
        )

        result["explanation"] = {
            "engine_mode": self.mode,
            "token_count": analysis["token_count"],
            "removed_urls": analysis["removed_urls"],
            "removed_mentions": analysis["removed_mentions"],
            "leetspeak_fixes": analysis["leetspeak_fixes"],
            "slang_fixes": analysis["slang_fixes"],
            "matched_triggers": result.pop("matched_triggers"),
            "reasons": result.pop("reasons"),
            "confidence_margin": margin,
            "needs_review": result["confidence"] < 0.75,
        }
        return result

    def _extract_model_top_tokens(self, cleaned: str, predicted_label: str) -> list[str]:
        """Extract top contributing tokens when using a scikit-learn text pipeline."""
        try:
            if not hasattr(self.model, "named_steps"):
                return []
            steps = list(self.model.named_steps.values())
            if len(steps) < 2:
                return []
            vectorizer, classifier = steps[0], steps[-1]
            if not hasattr(vectorizer, "transform") or not hasattr(
                vectorizer, "get_feature_names_out"
            ):
                return []

            vec = vectorizer.transform([cleaned])
            feature_names = vectorizer.get_feature_names_out()
            nonzero_indices = vec.nonzero()[1]
            if len(nonzero_indices) == 0:
                return []

            if hasattr(classifier, "coef_") and hasattr(classifier, "classes_"):
                class_list = [str(c) for c in classifier.classes_]
                if predicted_label in class_list:
                    cls_idx = class_list.index(predicted_label)
                    coefs = (
                        classifier.coef_[cls_idx]
                        if classifier.coef_.shape[0] > 1
                        else classifier.coef_[0]
                    )
                    scored = [
                        (str(feature_names[i]), float(vec[0, i] * coefs[i]))
                        for i in nonzero_indices
                    ]
                    scored.sort(key=lambda item: item[1], reverse=True)
                    return [tok for tok, score in scored[:5] if score > 0]

            return [str(feature_names[i]) for i in nonzero_indices[:5]]
        except Exception:
            return []

    def _predict_with_model(self, raw_text: str, cleaned: str) -> dict[str, Any]:
        predicted_label = str(self.model.predict([cleaned])[0])
        probabilities: dict[str, float] = {label: 0.0 for label in VALID_LABELS}

        if hasattr(self.model, "predict_proba"):
            proba_values = self.model.predict_proba([cleaned])[0]
            for cls_name, score in zip(self.model.classes_, proba_values):
                key = str(cls_name)
                if key in probabilities:
                    probabilities[key] = round(float(score), 4)
        else:
            if predicted_label in probabilities:
                probabilities[predicted_label] = 1.0

        confidence = max(probabilities.values()) if probabilities else 1.0
        top_tokens = self._extract_model_top_tokens(cleaned, predicted_label)
        reasons = [
            f"Diklasifikasikan oleh model ML (.joblib) ke kategori '{predicted_label}' dengan keyakinan {round(confidence * 100)}%."
        ]
        if top_tokens:
            reasons.append(
                f"Token berkontribusi tertinggi: {', '.join(top_tokens)}."
            )

        return {
            "raw_text": raw_text,
            "clean_text": cleaned,
            "label": predicted_label,
            "confidence": round(confidence, 4),
            "probabilities": probabilities,
            "matched_triggers": top_tokens,
            "reasons": reasons,
        }

    def _predict_with_fallback(self, raw_text: str, cleaned: str) -> dict[str, Any]:
        spam_matches: list[str] = []
        for pattern in SPAM_PATTERNS:
            for match in pattern.findall(raw_text):
                token = str(match).strip()
                if token and token.lower() not in [m.lower() for m in spam_matches]:
                    spam_matches.append(token)

        cleaned_tokens = set(cleaned.split())
        hate_matches = sorted(
            kw
            for kw in HATE_SPEECH_KEYWORDS
            if kw in cleaned_tokens or (" " in kw and kw in cleaned)
        )

        spam_hits = len(spam_matches)
        hate_hits = len(hate_matches)

        if hate_hits > 0 and hate_hits >= spam_hits:
            hs_prob = min(0.86 + (hate_hits - 1) * 0.04, 0.96)
            spam_prob = 0.04
            aman_prob = round(1.0 - hs_prob - spam_prob, 4)
            label: PredictionLabel = "hate_speech"
            matched_triggers = hate_matches
            reasons = [
                f"Terdeteksi kata bermuatan penghinaan atau ujaran kasar ({', '.join(hate_matches)})."
            ]
        elif spam_hits > 0:
            spam_prob = min(0.84 + (spam_hits - 1) * 0.05, 0.96)
            hs_prob = 0.03
            aman_prob = round(1.0 - spam_prob - hs_prob, 4)
            label = "spam"
            matched_triggers = spam_matches
            reasons = [
                f"Terdeteksi pola promosi atau tautan mencurigakan ({', '.join(spam_matches)})."
            ]
        else:
            aman_prob = 0.92
            spam_prob = 0.05
            hs_prob = 0.03
            label = "aman"
            matched_triggers = []
            reasons = [
                "Tidak ditemukan kata kasar, ujaran kebencian, maupun pola tautan/promosi spam."
            ]

        probabilities = {
            "aman": round(aman_prob, 4),
            "spam": round(spam_prob, 4),
            "hate_speech": round(hs_prob, 4),
        }

        return {
            "raw_text": raw_text,
            "clean_text": cleaned,
            "label": label,
            "confidence": probabilities[label],
            "probabilities": probabilities,
            "matched_triggers": matched_triggers,
            "reasons": reasons,
        }
