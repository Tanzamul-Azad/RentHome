# Lister flow

**Job:** let an owner describe a free place and its full cost in three short steps, without an account.

**Users:** owners and caretakers in the pilot areas, often on a phone.

**Routes:** `/[lang]/list` (intro), `/list/place`, `/list/cost`, `/list/review`, `/list/done`. The draft is kept in this browser (localStorage) until the API exists; the review page says nothing is published yet.

## Steps

| # | Step | Owner question it answers | Pattern chosen |
|---|---|---|---|
| 1 | Place | What do you need from me? | Radio chips for type, block (grouped by area) and who may live there; floor inputs; feature checkboxes; inline "required" errors |
| 2 | Cost | How do I state the price? | Rent, service charge, utilities estimate, advance months; Bangla or Latin digits; a live preview of the total, marked "from" while parts are missing |
| 3 | Review | Did I get it right? | Every answer with an Edit link back to its step; submit is disabled until the required parts are there |

## States

Empty draft, resume ("Continue where you left off"), validation errors per field, partial totals.

## Intro page visual design (11 Dec 2026)

- **Hero:** a mint→sky blended hero. Its art is a phone showing the weekly SMS check and the lister's reply "1", so the main promise is shown working.
- **Steps:** an atmosphere photo of apartment blocks, with the three steps on three blends beside it.
- **Benefits:** three midnight cards for the facts listers care about (free during the pilot, number hidden until asked, one SMS a week).
