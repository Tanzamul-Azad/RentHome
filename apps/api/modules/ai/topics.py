"""What people ask about besides a home, told apart by the words they use.

Each topic has the ways to ask for it: every group of a way must be there, in any order. The web
holds the answers (`assistant.topics` in packages/i18n).
"""

import re

from common.words import clean, word

from .reply import Topic

_HOW = word(
    "how", "kivabe", "kibhabe", "kemne", "kmne", "ki vabe",
    "কীভাবে", "কিভাবে", "কেমনে", "কি ভাবে", "কী ভাবে",
)  # fmt: skip
_NOT = word(
    "not", "no", "never", "cannot", "can't", "didn't", "doesn't", "didnt", "doesnt", "na", "nai",
    "ni", "ashe ?ni", "pai ?ni", "না$", "নাই", "নেই", "নি$", "আসেনি", "আসে না", "পাইনি", "পাচ্ছি না",
)  # fmt: skip
_CODE = word("code", "otp", "কোড", "ওটিপি")
_POST = word(
    "list", "post", "advertise", "advertisement", "ad", "to-?let", "tolet", "add",
    "টু-?লেট", "বিজ্ঞাপন", "লিস্ট", "পোস্ট",
)  # fmt: skip
_MINE = word("my", "own", "amar", "nijer", "আমার", "নিজের")
_HOME = word("place", "home", "house", "flat", "room", "seat", "basa", "basha", "বাসা", "রুম",
             "সিট", "ফ্ল্যাট", "ঘর")  # fmt: skip
_MONEY = word("money", "fee", "fees", "charge", "cost", "taka", "free", "pay", "payment", "price",
              "commission", "টাকা", "ফি$", "ফ্রি", "খরচ", "চার্জ", "কমিশন")  # fmt: skip
_SITE = word("site", "website", "app", "find ?space", "you", "apnara", "apnader", "ekhane",
             "ফাইন্ড ?স্পেস", "সাইট", "অ্যাপ", "আপনারা", "আপনাদের", "এখানে")  # fmt: skip
_CHANGE = word("change", "edit", "update", "bodla", "bodlate", "বদলা", "পরিবর্তন", "এডিট")
_NUMBER = word("number", "phone", "contact", "nambar", "নম্বর", "নাম্বার", "ফোন")

_WAYS: list[tuple[Topic, list[tuple[str, ...]]]] = [
    ("scam", [
        (word("scam", "scammer", "fraud", "fake", "cheat", "protarona", "batpar", "vua", "bhua",
              "প্রতারণা", "প্রতারক", "বাটপার", "ভুয়া", "ঠকা", "ধোঁকা"),),
        (word("advance", "ogrim", "booking", "bikash", "bkash", "অগ্রিম", "বুকিং", "বিকাশ"),
         word("before", "send", "asks", "asking", "age", "pathate", "chay", "chaise", "আগে", "পাঠাতে",
              "পাঠিয়ে", "চায়$", "চাইছে", "চাচ্ছে")),
    ]),
    ("report", [
        (word("report", "complain", "complaint", "ovijog", "obhijog", "harass", "harassment",
              "রিপোর্ট", "অভিযোগ", "হয়রানি"),),
    ]),
    ("signin", [
        (_CODE, _NOT),
        (word("sign ?-?in", "log ?-?in", "login", "সাইন ইন", "লগ ?ইন"),
         f"{_HOW}|{_NOT}|{word('problem', 'somossa', 'সমস্যা', 'google', 'গুগল')}"),
        (word("password", "পাসওয়ার্ড"),),
    ]),
    ("erase", [
        (word("delete", "erase", "remove", "close", "muche", "মুছ", "ডিলিট", "মুছে"),
         word("account", "data", "information", "অ্যাকাউন্ট", "একাউন্ট", "তথ্য")),
    ]),
    ("account", [
        (_CHANGE, word("name", "account", "profile", "number", "email", "language", "naam",
                       "নাম", "অ্যাকাউন্ট", "একাউন্ট", "প্রোফাইল", "নম্বর", "ইমেইল")),
    ]),
    ("visit", [
        (word("visit", "see it", "see the", "view", "dekhte jabo", "dekhte jete", "gie dekh",
              "দেখতে যা", "দেখতে পারব", "dekhte parbo", "দেখতে যেতে", "গিয়ে দেখ"),),
    ]),
    ("vacant", [
        (word("rented", "still vacant", "confirm", "vara hoye", "ভাড়া হয়ে", "কনফার্ম"), _MINE),
        (word("hide", "remove", "take down", "pause", "off", "সরা", "নামা", "বন্ধ"), _POST),
    ]),
    ("photos", [
        (word("photo", "picture", "pic", "chobi", "ছবি"), f"{_HOW}|{_MINE}|{_POST}|"
         + word("upload", "take", "tola", "tulbo", "আপলোড", "তুল", "তোলা")),
    ]),
    ("post", [
        (_POST, f"{_HOW}|{_MINE}|"
         + word("want", "can i", "chai", "dibo", "dite", "চাই", "দেব", "দিতে")),
        (word("rent out", "vara dibo", "bhara dibo", "vara dite", "bhara dite", "landlord",
              "ভাড়া দেব", "ভাড়া দিব", "ভাড়া দিতে", "ভাড়া দেওয়"),),
    ]),
    ("fees", [
        (_MONEY, _SITE),
        (word("broker", "dalal", "commission", "দালাল", "কমিশন"),),
        (word("payment", "পেমেন্ট"), _HOW),
        (word("is it free", "free naki", "free ki", "ফ্রি নাকি", "ফ্রি কি", "টাকা লাগে", "taka lage"),),
    ]),
    ("taken", [
        (word("already rented", "already taken", "rented out", "vara hoye", "bhara hoye",
              "ভাড়া হয়ে"),),
    ]),
    ("number", [
        (word("who", "see", "show", "hide", "hidden", "ke", "dekhte", "dekhbe", "কে$",
              "দেখ", "গোপন"),
         _NUMBER),
        (word("owner", "malik", "landlord", "মালিক"), _NUMBER),
    ]),
    ("address", [
        (word("address", "location", "exact", "thikana", "ঠিকানা", "লোকেশন", "কোথায়"),
         f"{_HOW}|{_NOT}|{_HOME}|{word('exact', 'full', 'why', 'keno', 'কেন', 'পুরো', 'সঠিক')}"),
    ]),
    ("checks", [
        (word("verify", "verified", "verification", "check", "checked", "jachai", "trust",
              "যাচাই", "ভেরিফা", "বিশ্বাস"),),
    ]),
    ("fresh", [
        (word("confirmed", "really vacant", "still vacant", "asholei khali", "কনফার্ম", "আসলেই খালি",
              "সত্যিই খালি"),),
    ]),
    ("rent_guide", [
        (word("usual", "usually", "average", "typical", "typically", "generally", "normally",
              "fair",
              "sadharonoto", "shadharonoto", "gor",
              "koto porbe", "koto pore", "সাধারণত", "গড়", "কত পড়ে", "কত পড়বে", "কত হয়"),
         f"{_HOME}|{word('rent', 'vara', 'bhara', 'mess', 'ভাড়া', 'মেস')}"),
    ]),
    ("advance", [
        (word("advance", "advanced", "deposit", "ogrim", "অগ্রিম", "অ্যাডভান্স", "এডভান্স", "জামানত"),),
    ]),
    ("total", [
        (word("include", "included", "including", "total", "bill", "bills", "service charge",
              "dhora", "ধরা", "মোট", "বিল", "সার্ভিস চার্জ"),),
    ]),
    ("compare", [
        (word("compare", "comparison", "difference", "tulona", "pashapashi", "তুলনা", "পাশাপাশি",
              "মিলিয়ে দেখ"),),
    ]),
    ("alerts", [
        (word("alert", "notify", "notification", "inform me", "tell me when", "let me know",
              "janaben", "janaiyo", "janabe", "khobor", "অ্যালার্ট", "এলার্ট", "জানাবেন", "জানিও",
              "জানাবে", "নোটিফিকেশন", "খবর দি"),),
    ]),
    ("message", [
        (word("message", "chat", "talk", "contact", "reply", "jogajog", "kotha",
              "মেসেজ", "যোগাযোগ", "কথা বল", "রিপ্লাই"),
         word("owner", "landlord", "malik", "how", "kivabe", "মালিক", "কীভাবে", "কিভাবে")),
    ]),
    ("save", [
        (word("save", "favourite", "favorite", "heart", "সেভ", "পছন্দ"),
         f"{_HOW}|{word('where', 'what', 'kothay', 'কোথায়', 'কী$', 'কি$')}"),
    ]),
    ("language", [
        (word("bangla", "bengali", "english", "বাংলা", "ইংরেজি", "ইংলিশ"),
         f"{_HOW}|" + word("language", "bhasha", "change", "switch", "kore", "korbo",
                             "ভাষা", "বদল", "কর")),
    ]),
    ("phone_app", [
        (word("app", "install", "play ?store", "apk", "অ্যাপ", "ইনস্টল", "প্লে ?স্টোর"),),
    ]),
    ("broken", [
        (word("not working", "broken", "error", "bug", "stuck", "slow", "crash", "won't open",
              "not loading", "kaj kore na", "kaj korche na", "problem", "somossa", "hocche na",
              "কাজ করে না", "কাজ করছে না", "সমস্যা", "আটকে", "হচ্ছে না", "খুলছে না", "লোড হ"),),
    ]),
    ("papers", [
        (word("nid", "national id", "id card", "birth certificate", "document", "documents",
              "papers", "kagoj", "এনআইডি", "আইডি কার্ড", "পরিচয়পত্র", "কাগজপত্র"),),
    ]),
    ("areas", [
        (word("which area", "what area", "areas do", "kon kon area", "kon area", "outside dhaka",
              "chittagong", "chattogram", "sylhet", "কোন কোন এলাকা", "কোন এলাকা", "ঢাকার বাইরে",
              "চট্টগ্রাম", "সিলেট"),),
    ]),
    ("women", [
        (word("safe", "safety", "nirapod", "nirapotta", "নিরাপদ", "নিরাপত্তা"),),
    ]),
    ("person", [
        (word("human", "real person", "support", "helpline", "customer care", "talk to someone",
              "manush", "হেল্পলাইন", "সাপোর্ট", "মানুষের সাথে", "কারও সাথে"),),
    ]),
    ("privacy", [
        (word("privacy", "my data", "gopon", "data", "গোপনীয়তা", "তথ্য"),),
        (word("are you ai", "are you a robot", "robot", "chatgpt", "gemini", "রোবট"),),
    ]),
    ("abilities", [
        (word("what can you do", "who are you", "tumi ke", "apni ke", "ki korte paro", "ki ki paro",
              "help me", "তুমি কে", "আপনি কে", "কী করতে পার", "কি করতে পার", "কী কী পার",
              "সাহায্য কর"),),
        (r"^\s*(?:help|সাহায্য)\W*$",),
    ]),
    ("thanks", [
        (word("thanks", "thank you", "thank u", "dhonnobad", "dhonnobaad", "ধন্যবাদ", "থ্যাংক"),),
    ]),
    ("hello", [
        (word("hi", "hello", "hey", "salam", "assalamu", "assalamualaikum", "হ্যালো", "হাই$", "সালাম",
              "আসসালামু"),),
    ]),
]  # fmt: skip

_COMPILED = [
    (topic, [tuple(re.compile(group) for group in way) for way in ways]) for topic, ways in _WAYS
]

# These are about more than the home a sentence describes ("report the room in Uttara").
ABOUT_MORE: frozenset[Topic] = frozenset(
    {"scam", "report", "signin", "erase", "vacant", "photos", "post", "rent_guide", "alerts"}
)

_OPEN = re.compile(
    word("open", "show", "go to", "take me", "kholo", "khulo", "khulun", "dekhao", "dekhan",
         "niye jao", "jabo", "খোল", "খুলু", "দেখাও", "দেখান", "নিয়ে যাও", "নিয়ে চল", "যাব")
)  # fmt: skip
_PAGE_NAMES: list[tuple[str, str]] = [
    ("saved", word("saved", "favourites", "favorites", "সেভ", "পছন্দের")),
    ("messages", word("messages", "inbox", "chats", "মেসেজ", "ইনবক্স")),
    ("host", word("my places", "my listings", "dashboard", "my homes", "amar basa", "ড্যাশবোর্ড",
                  "আমার বাসা", "আমার টু-?লেট")),
    ("account", word("account", "profile", "settings", "my alerts", "অ্যাকাউন্ট", "একাউন্ট", "প্রোফাইল",
                     "সেটিংস", "আমার অ্যালার্ট")),
    ("signup", word("sign ?-?up", "সাইন আপ")),
    ("signin", word("sign ?-?in", "log ?-?in", "সাইন ইন", "লগ ?ইন")),
    ("terms", word("terms", "শর্ত")),
    ("privacy", word("privacy", "গোপনীয়তা")),
    ("help", word("help page", "সাহায্য পেজ", "সাহায্যের পেজ")),
    ("post", word("listing form", "টু-?লেট দেওয়ার")),
]  # fmt: skip


def topic_of(text: str) -> Topic | None:
    said = clean(text)
    for topic, ways in _COMPILED:
        if any(all(group.search(said) for group in way) for way in ways):
            return topic
    return None


def page_asked(text: str) -> str | None:
    """The page someone asks to be taken to ("open my messages")."""
    said = clean(text)
    if not _OPEN.search(said):
        return None
    return next((page for page, name in _PAGE_NAMES if re.search(name, said)), None)


PAGES_FOR: dict[Topic, list[str]] = {
    "fees": ["search", "post"],
    "total": ["search"],
    "visit": ["safety"],
    "scam": ["report", "safety"],
    "report": ["report"],
    "checks": ["safety"],
    "fresh": ["safety"],
    "taken": ["report"],
    "address": ["safety"],
    "number": ["privacy"],
    "women": ["safety", "report"],
    "areas": ["search"],
    "post": ["post"],
    "vacant": ["host"],
    "photos": ["post", "host"],
    "alerts": ["search", "account"],
    "save": ["saved"],
    "compare": ["saved"],
    "message": ["messages"],
    "signin": ["signin", "write"],
    "account": ["account"],
    "erase": ["account"],
    "broken": ["write"],
    "person": ["write"],
    "privacy": ["privacy"],
    "gone": ["search"],
}
