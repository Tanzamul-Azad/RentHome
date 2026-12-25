# ADR 0016: Smart features run on rules and our own data

Date: 25 Dec 2026 · Status: accepted; the assistant is decided in ADR 0018

**Context:** The product should do more than list places, and running costs must stay at 0 taka (ADR 0012). A paid language model would add a bill for every search and could invent facts about a home.

**Decision:**
- **Search in your own words** (`modules/discovery/describe.py`) reads Bangla, Banglish and English sentences with word lists and patterns, and turns them into the normal filters. The person sees and can remove every filter it understood. What it did not understand is left out, never guessed.
- **Rent guide** (`rent_guide.py`) compares a rent with similar places on the site. It says nothing below ten of them (`RENT_GUIDE_MIN`), and always says how many it counted.
- **Freshness** (`modules/availability`): an owner is asked 7, 10 and 13 days after the last confirmation, and answers with one tap from a signed link. A place without an answer for 14 days leaves search by itself.
- **Safety in messages** (`modules/messaging`): a message that asks for money before a visit gets a warning beside it.
- The UI never calls these "AI".

**Consequences:** Answers are free, immediate and testable. New phrasings need a new rule and a test. A model can replace the reader later behind the same endpoint.
