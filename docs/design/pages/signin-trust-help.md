# Sign in, Trust and safety, About, Help

## Sign in (`/[lang]/signin?next=…`)

**Job:** confirm a Bangladeshi mobile number before contact. Accepts Bangla digits and `+880`; checks `01[3-9]` and 11 digits. `next` may only point inside the site, in the same language. Development accepts a fixed test code; see the [sign-in flow](auth.md).

## Trust and safety (`/[lang]/safety`)

**Job:** explain each check behind the evidence chips (owner permission, site visit, photos on site, phone), then four plain sections: freshness (a sample reminder), the full cost (never "negotiable"), privacy (no exact address or pin) and what happens when a renter reports a listing.

## About (`/[lang]/about`)

**Job:** who we are, the four principles, and the areas we cover, with a way into search. No invented numbers, logos or quotes.

## Help (`/[lang]/help`)

**Job:** answer questions by topic (`<details>`, FAQPage structured data) and accept a demo report at `#report`. A listing link preselects the place. A reason is required. The optional note survives an offline retry while the form stays open. No moderation deadline is promised.

## Visual design, 25 Dec 2026

- **Openers:** About, the list intro, the 404 page and the signed-out Saved, Messages and Account pages open with `PersonHero`: one wide picture that holds a person and a Dhaka place in the same light. The words lie on a midnight shade at its left; on a phone the picture stands under the words. Each page has its own scene (`src/images/scenes`): a student hunting along a wall of To-Lets (About), an owner at his gate with the keys (list), a student on a bench (404), a student at her desk (saved), a student reading good news (messages, account).
- **Why one picture:** a cut-out person on another photo looked pasted (founder, 25 Dec 2026).
- **Sign in:** the form on the page, and beside it a panel that follows the step: a renter or an owner on the way in, a phone receiving the code, then a student choosing.
- **Labels:** the pictures carry no note about how they were made (founder, 26 Dec 2026). None is used near a listing, a check or a team page, and none is captioned as a real named place.
- **Safety** leads with a working place page whose evidence is labelled and dated, not with a person: there the proof is the subject.
- **Grounds:** cool white, pale blue and mint. No cream, no blobs.

## About, Safety and Help · 12 December 2026

- A renter needs to understand the promise, see the checks, find an answer or report a problem.
- Pair the costs with the promise on About. Use dates as the spine of Safety. Group Help by question topic.
- Prefer ruled sections and native disclosures. Keep the existing report form and anchor links.
- Use existing brand tokens, Bengali type, navy and off-white with a single visual focus per section.
- Preserve loading, empty, offline, unavailable and sample states. Check keyboard navigation and both languages on phones.

Patterns reviewed from [Design Monks · About](https://www.designmonks.co/about), [Dribbble · Trust Center](https://dribbble.com/shots/19126815-Trust-Center), [Dribbble · Help Centre](https://dribbble.com/search/help-centre-page), [Design Monks · Contact](https://www.designmonks.co/contact), [Design Monks · Dwelio](https://www.designmonks.co/projects/dwelio-a-modern-real-estate-experience). Reference assets stay on the original sites.
