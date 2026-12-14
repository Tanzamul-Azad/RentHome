"""Message texts in both languages. Codes and links are filled in; nothing else is personal."""

from typing import Literal

Lang = Literal["bn", "en"]

SIGN_IN_CODE: dict[Lang, str] = {
    "en": "{code} is your bharaghor code. It works for 5 minutes. Never share it with anyone.",
    "bn": "{code} আপনার ভাড়াঘর কোড। ৫ মিনিট কাজ করবে। কাউকে বলবেন না।",
}

SIGN_IN_SUBJECT: dict[Lang, str] = {
    "en": "Your bharaghor code",
    "bn": "আপনার ভাড়াঘর কোড",
}

ALERT_TEXT: dict[Lang, str] = {
    "en": "{count} new places match your bharaghor alert: {link}",
    "bn": "আপনার ভাড়াঘর অ্যালার্টের সাথে মেলে এমন {count}টি নতুন জায়গা: {link}",
}

ALERT_SUBJECT: dict[Lang, str] = {
    "en": "New places for your search",
    "bn": "আপনার খোঁজের নতুন জায়গা",
}
