import csv
import re
from functools import lru_cache
from pathlib import Path

SLANG_CSV_PATH = Path(__file__).resolve().parent / "data" / "kamus_slang.csv"

LEETSPEAK_MAP = str.maketrans(
    {
        "0": "o",
        "1": "i",
        "3": "e",
        "4": "a",
        "5": "s",
        "6": "g",
        "7": "t",
        "8": "b",
    }
)

DEFAULT_SLANG_DICT: dict[str, str] = {
    "dlm": "dalam",
    "yg": "yang",
    "gak": "tidak",
    "ga": "tidak",
    "gk": "tidak",
    "tdk": "tidak",
    "nggak": "tidak",
    "ngga": "tidak",
    "bgt": "banget",
    "brani": "berani",
    "blakang": "belakang",
    "dsar": "dasar",
    "dgn": "dengan",
    "utk": "untuk",
    "krn": "karena",
    "jd": "jadi",
    "sy": "saya",
    "gw": "saya",
    "gue": "saya",
    "lu": "kamu",
    "lo": "kamu",
    "klo": "kalau",
    "kl": "kalau",
    "bkn": "bukan",
    "udh": "sudah",
    "udah": "sudah",
    "blm": "belum",
    "org": "orang",
    "bener": "benar",
    "cuman": "cuman",
    "hub": "hubungi",
    "ig": "instagram",
    "wa": "whatsapp",
    "kak": "kakak",
    "bg": "bang",
    "min": "admin",
}

URL_PATTERN = re.compile(r"(https?://\S+|www\.\S+|wa\.me/\S+)", re.IGNORECASE)
MENTION_PATTERN = re.compile(r"@\w+")
NON_ALNUM_PATTERN = re.compile(r"[^a-z0-9\s]")
WHITESPACE_PATTERN = re.compile(r"\s+")


@lru_cache(maxsize=1)
def load_slang_dictionary() -> dict[str, str]:
    """Load built-in slang mappings merged with data/kamus_slang.csv if present."""
    slang_dict = dict(DEFAULT_SLANG_DICT)

    if SLANG_CSV_PATH.exists():
        with SLANG_CSV_PATH.open("r", encoding="utf-8", newline="") as csv_file:
            reader = csv.DictReader(csv_file)
            for row in reader:
                slang = (row.get("slang") or "").strip().lower()
                formal = (row.get("formal") or "").strip().lower()
                if slang and formal:
                    slang_dict[slang] = formal

    return slang_dict


def _normalize_token(token: str, slang_dict: dict[str, str]) -> str:
    """Normalize leetspeak inside alphanumeric words and map known slang."""
    if token.isdigit():
        return ""

    if any(ch.isalpha() for ch in token) and any(ch.isdigit() for ch in token):
        token = token.translate(LEETSPEAK_MAP)

    token = re.sub(r"\d+", "", token)
    if not token:
        return ""

    return slang_dict.get(token, token)


def clean_text(text: str) -> str:
    """Clean and normalize Indonesian social/comment text for NLP inference."""
    if not text:
        return ""

    normalized = text.lower()
    normalized = URL_PATTERN.sub(" ", normalized)
    normalized = MENTION_PATTERN.sub(" ", normalized)
    normalized = NON_ALNUM_PATTERN.sub(" ", normalized)

    slang_dict = load_slang_dictionary()
    tokens = [
        _normalize_token(token, slang_dict)
        for token in WHITESPACE_PATTERN.split(normalized.strip())
        if token
    ]

    return " ".join(token for token in tokens if token)
