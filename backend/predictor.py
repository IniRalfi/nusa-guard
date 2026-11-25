import re
from pathlib import Path
from typing import Any, Literal

import joblib

from preprocessing import clean_text

PredictionLabel = Literal["aman", "spam", "hate_speech"]
VALID_LABELS: tuple[PredictionLabel, ...] = ("aman", "spam", "hate_speech")
MODEL_PATH = Path(__file__).resolve().parent / "models" / "model_pipeline.joblib"

SPAM_PATTERNS: tuple[re.Pattern[str], ...] = (
    re.compile(r"(https?://|www\.|wa\.me/|bit\.ly/)", re.IGNORECASE),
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
        """Run text preprocessing and return classification label and probabilities."""
        cleaned = clean_text(raw_text)

        if self.model_loaded and self.model is not None:
            return self._predict_with_model(raw_text, cleaned)

        return self._predict_with_fallback(raw_text, cleaned)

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
        return {
            "raw_text": raw_text,
            "clean_text": cleaned,
            "label": predicted_label,
            "confidence": round(confidence, 4),
            "probabilities": probabilities,
        }

    def _predict_with_fallback(self, raw_text: str, cleaned: str) -> dict[str, Any]:
        spam_hits = sum(len(pattern.findall(raw_text)) for pattern in SPAM_PATTERNS)
        cleaned_tokens = set(cleaned.split())
        hate_hits = sum(1 for kw in HATE_SPEECH_KEYWORDS if kw in cleaned_tokens or kw in cleaned)

        if hate_hits > 0 and hate_hits >= spam_hits:
            hs_prob = min(0.86 + (hate_hits - 1) * 0.04, 0.96)
            spam_prob = 0.04
            aman_prob = round(1.0 - hs_prob - spam_prob, 4)
            label: PredictionLabel = "hate_speech"
        elif spam_hits > 0:
            spam_prob = min(0.84 + (spam_hits - 1) * 0.05, 0.96)
            hs_prob = 0.03
            aman_prob = round(1.0 - spam_prob - hs_prob, 4)
            label = "spam"
        else:
            aman_prob = 0.92
            spam_prob = 0.05
            hs_prob = 0.03
            label = "aman"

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
        }
