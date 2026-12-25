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

# The message itself stays on the site: an inbox preview should not show someone's words.
MESSAGE_SUBJECT: dict[Lang, str] = {
    "en": "{name} sent you a message",
    "bn": "{name} আপনাকে মেসেজ পাঠিয়েছেন",
}

MESSAGE_TEXT: dict[Lang, str] = {
    "en": "{name} wrote to you on bharaghor. Read it and reply here: {link}",
    "bn": "{name} ভাড়াঘরে আপনাকে লিখেছেন। এখানে পড়ুন ও উত্তর দিন: {link}",
}

CATEGORY: dict[Lang, dict[str, str]] = {
    "en": {"seat": "seat", "room": "room", "mess": "mess place", "flat": "flat"},
    "bn": {"seat": "সিট", "room": "রুম", "mess": "মেসের সিট", "flat": "ফ্ল্যাট"},
}

VACANT_SUBJECT: dict[Lang, str] = {
    "en": "Is your {place} in {block} still vacant?",
    "bn": "{block}-এ আপনার {place} কি এখনো খালি?",
}

VACANT_TEXT: dict[Lang, str] = {
    "en": "Is your {place} in {block} still vacant? Tap to answer, no sign-in needed: {link}\n"
    "Places not confirmed for 14 days stop showing in search.",
    "bn": "{block}-এ আপনার {place} কি এখনো খালি? এক ট্যাপে জানান, সাইন ইন লাগবে না: {link}\n"
    "১৪ দিন কনফার্ম না করলে জায়গাটা আর সার্চে দেখায় না।",
}

ALERT_TEXT: dict[Lang, str] = {
    "en": "{count} new places match your bharaghor alert: {link}",
    "bn": "আপনার ভাড়াঘর অ্যালার্টের সাথে মেলে এমন {count}টি নতুন জায়গা: {link}",
}

ANSWER_SUBJECT: dict[Lang, str] = {
    "en": "Our answer to your question {reference}",
    "bn": "আপনার প্রশ্ন {reference}-এর উত্তর",
}

REPORT_SUBJECT: dict[Lang, str] = {
    "en": "We looked at your report {reference}",
    "bn": "আপনার অভিযোগ {reference} আমরা দেখেছি",
}

REPORT_ACTIONED: dict[Lang, str] = {
    "en": "Thank you for report {reference}. You were right to tell us, and we acted on it.",
    "bn": "অভিযোগ {reference}-এর জন্য ধন্যবাদ। আপনার কথা ঠিক ছিল, আমরা ব্যবস্থা নিয়েছি।",
}

REPORT_KEPT: dict[Lang, str] = {
    "en": "Thank you for report {reference}. We checked the place and found nothing to change. "
    "If you see something new, please report it again.",
    "bn": "অভিযোগ {reference}-এর জন্য ধন্যবাদ। জায়গাটা দেখেছি, বদলানোর মতো কিছু পাইনি। "
    "নতুন কিছু চোখে পড়লে আবার জানান।",
}

ALERT_SUBJECT: dict[Lang, str] = {
    "en": "New places for your search",
    "bn": "আপনার খোঁজের নতুন জায়গা",
}
