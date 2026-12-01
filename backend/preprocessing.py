import csv
import re
from functools import lru_cache
from pathlib import Path
from typing import Any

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


def _normalize_token_detailed(
    token: str, slang_dict: dict[str, str]
) -> tuple[str, dict[str, str] | None, dict[str, str] | None]:
    """Normalize a single token and return any leetspeak or slang transformation."""
    if token.isdigit():
        return "", None, None

    leet_fix: dict[str, str] | None = None
    slang_fix: dict[str, str] | None = None

    # Collapse 3+ repeated letters (e.g. anjiiing -> anjiing)
    token = re.sub(r"([a-z])\1{2,}", r"\1\1", token)

    # Translate leetspeak digits inside words (e.g. p3nipu -> penipu, 4njing -> anjing)
    # while leaving measurement prefixes like 10cm untouched.
    if any(ch.isalpha() for ch in token) and any(ch.isdigit() for ch in token):
        translated = re.sub(
            r"(?<=[a-z])[01345678](?=[a-z])|^[01345678](?=[a-z]{3,})",
            lambda m: m.group(0).translate(LEETSPEAK_MAP),
            token,
        )
        if translated != token:
            leet_fix = {"original": token, "normalized": translated}
        token = translated

    token = re.sub(r"\d+", "", token)
    if not token:
        return "", leet_fix, None

    formal = slang_dict.get(token, token)
    if formal != token:
        slang_fix = {"original": token, "normalized": formal}

    return formal, leet_fix, slang_fix


def analyze_text(text: str) -> dict[str, Any]:
    """Clean text and return detailed preprocessing transformations."""
    if not text:
        return {
            "clean_text": "",
            "removed_urls": [],
            "removed_mentions": [],
            "leetspeak_fixes": [],
            "slang_fixes": [],
            "token_count": 0,
        }

    lowered = text.lower()
    removed_urls = URL_PATTERN.findall(lowered)
    removed_mentions = MENTION_PATTERN.findall(lowered)

    normalized = URL_PATTERN.sub(" ", lowered)
    normalized = MENTION_PATTERN.sub(" ", normalized)
    normalized = NON_ALNUM_PATTERN.sub(" ", normalized)

    slang_dict = load_slang_dictionary()
    clean_tokens: list[str] = []
    leetspeak_fixes: list[dict[str, str]] = []
    slang_fixes: list[dict[str, str]] = []

    for raw_token in WHITESPACE_PATTERN.split(normalized.strip()):
        if not raw_token:
            continue
        cleaned_token, leet_fix, slang_fix = _normalize_token_detailed(
            raw_token, slang_dict
        )
        if leet_fix:
            leetspeak_fixes.append(leet_fix)
        if slang_fix:
            slang_fixes.append(slang_fix)
        if cleaned_token:
            clean_tokens.append(cleaned_token)

    return {
        "clean_text": " ".join(clean_tokens),
        "removed_urls": removed_urls,
        "removed_mentions": removed_mentions,
        "leetspeak_fixes": leetspeak_fixes,
        "slang_fixes": slang_fixes,
        "token_count": len(clean_tokens),
    }


def clean_text(text: str) -> str:
    """Clean and normalize Indonesian social/comment text for NLP inference."""
    return str(analyze_text(text)["clean_text"])
