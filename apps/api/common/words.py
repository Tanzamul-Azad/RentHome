"""Matching words the way people type them: English, Bangla or Banglish, with their endings."""

import re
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


# Everyday Bangla words typed with Latin letters that are not English words too.
_BANGLISH = re.compile(
    r"\b(?:ache|achhe|ase|asey|ami|amar|amader|apni|apnar|basa|basha|bari|vara|bhara|bhalo|valo|"
    r"chai|cheleder|chele|dame|dibo|dite|dorkar|ekta|ekti|hobe|jonne|jonno|kache|khujchi|khujtesi|"
    r"ki|kibhabe|kivabe|kom|kore|korbo|korte|kothay|koto|koyta|lage|lagbe|lagle|meyeder|meye|moddhe|"
    r"nai|nei|nibo|parbo|pabo|pawa|thakle|theke)\b"
)


def in_bangla(text: str) -> bool:
    """Whether someone writes Bangla, in its own letters or in Latin ones ("room lagbe")."""
    text = clean(text)
    return bool(re.search(rf"[{BANGLA}]", text) or _BANGLISH.search(text))
