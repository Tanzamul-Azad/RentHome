"""Matching words the way people type them: English, Bangla or Banglish, with their endings."""

import unicodedata

_DIGITS = str.maketrans("০১২৩৪৫৬৭৮৯", "0123456789")
BANGLA = "\u0980-\u09ff"


def clean(text: str) -> str:
    """Lower case, one form for each Bangla letter, and Latin digits."""
    return unicodedata.normalize("NFC", text).translate(_DIGITS).lower()


def word(*forms: str) -> str:
    """Any of the forms as a whole word, with the endings Bangla and Banglish add ("rampurate",
    "রামপুরায়"). Bangla forms may end in "$" to refuse an ending that makes another word."""
    latin = [f for f in map(clean, forms) if f.isascii()]
    bangla = [f for f in map(clean, forms) if not f.isascii()]
    parts = []
    if latin:
        parts.append(rf"\b(?:{'|'.join(latin)})(?:-?(?:r|er|e|te|ey|der|s|ta))?\b")
    if bangla:
        whole = "|".join(f[:-1] + f"(?![{BANGLA}])" if f.endswith("$") else f for f in bangla)
        parts.append(rf"(?<![{BANGLA}])(?:{whole})[{BANGLA}]*")
    return "(?:" + "|".join(parts) + ")"
