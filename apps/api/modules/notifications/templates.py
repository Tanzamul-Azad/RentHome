"""Message texts in both languages. Codes and links are filled in; nothing else is personal."""

from common.lang import Lang

SIGN_IN_CODE: dict[Lang, str] = {
    "en": "{code} is your Find Space code. It works for 5 minutes. Never share it with anyone.",
    "bn": "আপনার Find Space কোড {code}। ৫ মিনিট চলবে। কাউকে বলবেন না।",
}

SIGN_IN_SUBJECT: dict[Lang, str] = {
    "en": "Your Find Space code",
    "bn": "আপনার Find Space কোড",
}

# The message itself stays on the site: an inbox preview should not show someone's words.
MESSAGE_SUBJECT: dict[Lang, str] = {
    "en": "{name} sent you a message",
    "bn": "{name} আপনাকে মেসেজ পাঠিয়েছেন",
}

MESSAGE_TEXT: dict[Lang, str] = {
    "en": "{name} wrote to you on Find Space. Read it and reply here: {link}",
    "bn": "Find Space-এ {name} আপনাকে লিখেছেন। এখানে পড়ে উত্তর দিন: {link}",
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
    "bn": "{block}-এ আপনার {place} কি এখনো খালি? এক চাপেই জানান, সাইন ইন লাগবে না: {link}\n"
    "১৪ দিন না জানালে বাসাটা আর সার্চে দেখায় না।",
}

PLACE_NAME: dict[Lang, dict[str, str]] = {
    "en": {"seat": "Seat", "room": "Room", "mess": "Mess seat", "flat": "Flat"},
    "bn": CATEGORY["bn"],
}

PRICE: dict[Lang, str] = {"en": "Tk {amount} a month in all", "bn": "মাসে মোট {amount} টাকা"}
PRICE_FROM: dict[Lang, str] = {
    "en": "from Tk {amount} a month",
    "bn": "মাসে {amount} টাকা থেকে",
}
FREE_NOW: dict[Lang, str] = {"en": "vacant now", "bn": "এখনই খালি"}
FREE_FROM: dict[Lang, str] = {"en": "free from {date}", "bn": "{date} থেকে খালি"}

ALERT_PLACE: dict[Lang, str] = {
    "en": "{place} in {block}, {price}, {when}",
    "bn": "{block}-এ {place}, {price}, {when}",
}

ALERT_ONE_SUBJECT: dict[Lang, str] = {
    "en": "Just vacant: {place}",
    "bn": "এইমাত্র খালি: {place}",
}

ALERT_ONE: dict[Lang, str] = {
    "en": "A home you were waiting for: {place}. See it: {link}",
    "bn": "যেমন বাসা খুঁজছিলেন: {place}। দেখুন: {link}",
}

ALERT_MANY_SUBJECT: dict[Lang, str] = {
    "en": "{count} homes you were waiting for",
    "bn": "যেমন খুঁজছিলেন, এমন {count}টি বাসা খালি",
}

ALERT_MANY: dict[Lang, str] = {
    "en": "{count} homes you were waiting for:\n{places}\nSee them all: {link}",
    "bn": "যেমন খুঁজছিলেন, এমন {count}টি বাসা খালি:\n{places}\nসবগুলো দেখুন: {link}",
}

ALERT_STOP: dict[Lang, str] = {
    "en": "Stop or change this alert: {link}",
    "bn": "এই অ্যালার্ট বন্ধ করতে বা বদলাতে: {link}",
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
    "bn": "অভিযোগ {reference}-এর জন্য ধন্যবাদ। বাসাটা দেখেছি, বদলানোর মতো কিছু পাইনি। "
    "নতুন কিছু চোখে পড়লে আবার জানান।",
}
