# Lister flow

**Job:** let an owner describe a free place and its full cost in three short steps, without an account.

**Users:** owners and caretakers anywhere in Dhaka, often on a phone.

**Routes:** `/[lang]/list` (intro), `/list/place`, `/list/cost`, `/list/review`, `/list/done`. The draft is kept in this browser (localStorage) until the API exists; the review page says nothing is published yet.

## Steps

| # | Step | Owner question it answers | Pattern chosen |
|---|---|---|---|
| 1 | Place | What do you need from me? | Radio chips for type, block (grouped by area) and who may live there; floor inputs; feature checkboxes; inline "required" errors |
| 2 | Cost | How do I state the price? | Rent, service charge, utilities estimate, advance months; Bangla or Latin digits; a live preview of the total, marked "from" while parts are missing |
| 3 | Review | Did I get it right? | Every answer with an Edit link back to its step; an incomplete draft focuses a summary with links to the missing sections |

## States

Empty draft, resume, validation errors per field, partial totals and a warning if the browser can only keep edits in memory. A storage failure still permits the current journey through review.

The sky-tinted progress panel links to completed steps. The receipt shows monthly cost first, with a dotted rule above move-in cost. Finishing returns the same receipt and an edit action. Opening the last URL without a draft offers a start action.

## Intro page visual design (11 Dec 2026)

- **Hero:** a mint→sky blended hero. Its art is a phone showing the weekly SMS check and the lister's reply "1", so the main promise is shown working.
- **Steps:** an atmosphere photo of apartment blocks, with the three steps on three blends beside it.
- **Benefits:** three midnight cards for the facts listers care about (free during the pilot, number hidden until asked, one SMS a week).

## Photography guide

The intro ends with a sky-to-mint section at `/list#photo-guide`. The same guidance opens inside the place step without leaving the draft. Photograph the room from its doorway, the bed and study space together, then the shared kitchen and bathroom separately. Use daylight and exclude faces, paperwork and house numbers. The review screen previews up to 15 local JPEG, PNG or WebP files (8 MB each), checks that they decode and supports removal and cover selection. The preparation checklist suggests at least four. Pending photos stay on this browser in IndexedDB, separately for the unsent draft and each account place. If storage is blocked they last only for this visit. Signing out clears the draft and pending pictures.

The receipt treats both monthly and move-in amounts as lower bounds if any recurring charge is missing. An unknown advance keeps the move-in amount unknown.

## Returning to a draft

Finish later records the current step. On older drafts the core place fields and rent determine where to resume. Editing a section from review returns there after validation. Place includes household preferences, facilities and rules. Cost distinguishes zero from unknown and shows a lower bound while a component is missing. Review includes the date, owner or representative choice and contact preferences. These are preparation for a future submission. No ownership verification, photos, messages or publication leave the browser.

## Listing introduction · 12 December 2026

- An owner needs to know what to prepare before starting a draft.
- Pair the three steps with one wide Dhaka image and give photo guidance a separate place.
- Keep Start and Resume visible. Offer owners a way back to their inventory.
- Use existing brand tokens, Bengali type, navy and off-white with a single visual focus per section.
- Preserve loading, empty, offline, unavailable and sample states. Check keyboard navigation and both languages on phones.

Patterns reviewed from [Design Monks · Dwelio](https://www.designmonks.co/projects/dwelio-a-modern-real-estate-experience), [Design Monks · About](https://www.designmonks.co/about), [Dribbble · SolGuruz](https://dribbble.com/shots/26427422-Smart-Property-Management-Dashboard-UI), [Dribbble · Tyler Jones](https://dribbble.com/shots/25799393-Property-Management-Dashboard). Reference assets stay on the original sites.
