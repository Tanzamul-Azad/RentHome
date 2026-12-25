import pytest

from modules.messaging.signals import warnings


@pytest.mark.parametrize(
    ("text", "expected"),
    [
        ("Please send 2000 to my bKash to hold the seat", ["advance"]),
        ("age 5000 taka advance den, tarpor basa dekhabo", ["advance"]),
        ("bikash e 500 taka pathan", ["advance"]),
        ("আগে ২০০০ টাকা অগ্রিম পাঠান, তারপর দেখাবো", ["advance"]),
        ("বিকাশে ৫০০ টাকা পাঠিয়ে দিন", ["advance"]),
        ("Apnar OTP ta bolen", ["code"]),
        ("মোবাইলে যে কোডটা গেছে সেটা বলুন", ["code"]),
        ("Details here: https://bit.ly/x1", ["link"]),
        ("Share the code and pay on www.example.com", ["code", "link"]),
    ],
)
def test_the_usual_tricks_are_spotted(text: str, expected: list[str]) -> None:
    assert warnings(text) == expected


@pytest.mark.parametrize(
    "text",
    [
        "Is the seat still vacant? Can I visit on Friday after 5?",
        "Advance koto? Service charge alada?",
        "The advance is two months, paid when you move in.",
        "ভাড়া কত? গ্যাস লাইনের নাকি সিলিন্ডার?",
        "অগ্রিম দুই মাসের, ওঠার দিন দিতে হয়।",
        "Bashay lift ache, wifi nije nite hobe.",
        "নগদ টাকায় ভাড়া দিলে রশিদ পাবেন।",
        "Gate 11 tay bondho hoy.",
    ],
)
def test_ordinary_questions_raise_nothing(text: str) -> None:
    assert warnings(text) == []
