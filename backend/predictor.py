import re
from pathlib import Path
from typing import Any, Literal

import joblib

from preprocessing import analyze_text

PredictionLabel = Literal["aman", "spam", "hate_speech"]
VALID_LABELS: tuple[PredictionLabel, ...] = ("aman", "spam", "hate_speech")
MODEL_DIR = Path(__file__).resolve().parent / "models"
MODEL_CANDIDATES: tuple[str, ...] = (
    "model_moderasi.joblib",
    "model_pipeline.joblib",
    "model_moderasi_kel5.joblib",
)
MODEL_PATH = MODEL_DIR / MODEL_CANDIDATES[0]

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
    "bego",
    "bloon",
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
    "bacot",
    "tai",
    "jelek",
    "tidak guna",
    "norak",
    "kampungan",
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
        candidates = [self.model_path] + [
            MODEL_DIR / name for name in MODEL_CANDIDATES if (MODEL_DIR / name) != self.model_path
        ]
        for candidate in candidates:
            if candidate.exists():
                self.model_path = candidate
                self.model = joblib.load(candidate)
                self.model_loaded = True
                self.mode = "ml_model"
                return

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

        # Hybrid guard: catch explicit spam links/patterns or abusive keywords
        # that the TF-IDF model missed when classifying as 'aman'.
        if predicted_label == "aman":
            hate_matches = self._find_hate_matches(cleaned)
            spam_matches = self._find_spam_matches(raw_text)
            has_url = bool(SPAM_PATTERNS[0].search(raw_text))

            if hate_matches:
                hs_score = min(0.84 + (len(hate_matches) - 1) * 0.04, 0.95)
                remaining = round(1.0 - hs_score, 4)
                spam_score = round(min(probabilities.get("spam", 0.04), remaining * 0.4), 4)
                aman_score = round(1.0 - hs_score - spam_score, 4)
                probabilities = {
                    "aman": aman_score,
                    "spam": spam_score,
                    "hate_speech": round(hs_score, 4),
                }
                predicted_label = "hate_speech"
                confidence = probabilities["hate_speech"]
                top_tokens = hate_matches
                reasons = [
                    f"Ditahan oleh filter hibrida (ML + Rule Guard) karena terdeteksi kata bermuatan penghinaan atau ujaran kasar ({', '.join(hate_matches)})."
                ]
            elif (has_url and len(spam_matches) >= 1) or len(spam_matches) >= 2:
                spam_score = min(0.84 + (len(spam_matches) - 1) * 0.03, 0.95)
                remaining = round(1.0 - spam_score, 4)
                hs_score = round(min(probabilities.get("hate_speech", 0.05), remaining * 0.4), 4)
                aman_score = round(1.0 - spam_score - hs_score, 4)
                probabilities = {
                    "aman": aman_score,
                    "spam": round(spam_score, 4),
                    "hate_speech": hs_score,
                }
                predicted_label = "spam"
                confidence = probabilities["spam"]
                top_tokens = spam_matches
                reasons = [
                    f"Ditahan oleh filter hibrida (ML + Rule Guard) karena terdeteksi tautan/pola promosi ({', '.join(spam_matches)}) yang tidak terlihat setelah pembersihan URL."
                ]

        return {
            "raw_text": raw_text,
            "clean_text": cleaned,
            "label": predicted_label,
            "confidence": round(confidence, 4),
            "probabilities": probabilities,
            "matched_triggers": top_tokens,
            "reasons": reasons,
        }

    def _find_spam_matches(self, raw_text: str) -> list[str]:
        spam_matches: list[str] = []
        for pattern in SPAM_PATTERNS:
            for match in pattern.findall(raw_text):
                token = str(match).strip()
                if token and token.lower() not in [m.lower() for m in spam_matches]:
                    spam_matches.append(token)
        return spam_matches

    def _find_hate_matches(self, cleaned: str) -> list[str]:
        cleaned_tokens = set(cleaned.split())
        return sorted(
            kw
            for kw in HATE_SPEECH_KEYWORDS
            if kw in cleaned_tokens or (" " in kw and kw in cleaned)
        )

    def _predict_with_fallback(self, raw_text: str, cleaned: str) -> dict[str, Any]:
        spam_matches = self._find_spam_matches(raw_text)
        hate_matches = self._find_hate_matches(cleaned)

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
