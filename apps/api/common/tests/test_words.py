import pytest

from common.words import in_bangla


@pytest.mark.parametrize(
    "text",
    ["মিরপুরে মেস আছে?", "rampura te 8000 er moddhe room lagbe", "Basha list korte taka lage?"],
)
def test_bangla_is_known_in_either_script(text: str) -> None:
    assert in_bangla(text)


@pytest.mark.parametrize(
    "text",
    [
        "A women's seat near NSU under 7000 with wifi",
        "How do I report a fake listing?",
        "Is a mess in Mohakhali under 5,000 taka vacant?",
    ],
)
def test_english_with_dhaka_names_is_english(text: str) -> None:
    assert not in_bangla(text)
