# packages/i18n

Message catalogues and formatters for `bn` (default) and `en`, used through next-intl.

Planned contents:
- `messages/bn.json`, `messages/en.json`, with the same keys in both (CI fails on a missing key).
- Formatters: money with lakh grouping (৳১,২০,০০০ / BDT 1,20,000), Bangla numerals in `bn`, relative time ("৬ ঘণ্টা আগে কনফার্ম" / "Confirmed 6 h ago").

Rules: Bangla strings run 20 to 40 percent longer than English, so test layouts with Bangla first. Never split Bangla text by character; use grapheme clusters or words.
