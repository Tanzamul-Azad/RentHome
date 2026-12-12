# Sign in, Trust and safety, About, Help

## Sign in (`/[lang]/signin?next=…`)

**Job:** confirm a Bangladeshi mobile number before contact. Accepts Bangla digits and `+880`; checks `01[3-9]` and 11 digits. `next` may only point inside the site, in the same language. The [sign-in flow](auth.md) uses simulated codes in development.

## Trust and safety (`/[lang]/safety`)

**Job:** explain each check behind the evidence chips (owner permission, site visit, photos on site, phone), then four plain sections: freshness (a sample reminder), the full cost (never "negotiable"), privacy (no exact address or pin) and what happens when a renter reports a listing.

## About (`/[lang]/about`)

**Job:** who we are, the four principles, and the pilot area, with a way into search. No invented numbers, logos or quotes.

## Help (`/[lang]/help`)

**Job:** answer questions by topic (`<details>`, FAQPage structured data) and accept a demo report at `#report`. A listing link preselects the place. A reason is required. The optional note survives an offline retry while the form stays open. No moderation deadline is promised.

## Visual design (11 Dec 2026, founder rule: never dull)

The founder found these pages plain and mostly white. They now follow the design skill §2b.

- **Shared pieces:**
  - The page sits on the warm off-white canvas.
  - Each page opens with `PageHero`: a blended ground, the title with one word in the To-Let tag highlight (`*word*` in the strings, rendered by `Marked`), and art.
  - Content pages close with `CtaBand` (midnight blend). The footer is midnight on every site page.
  - Sections reveal on scroll (`.reveal`, CSS only, off under reduced motion).
- **Art per page, each a different device:**
  - **About:** the Dhaka street drawing on midnight; a bento of four promise cards, each showing its promise working (a freshness chip, the four check chips, an example cost receipt, ৳0); the pilot area chips beside an atmosphere photo.
  - **Safety:** an example listing card with dated check chips; the four checks as numbered steps ending in a green "goes live" step; the four rules on four blends.
  - **Help:** the first three questions as floating cards; topic pills with icons; each topic on its own blend; the report section as a maroon band.
  - **Sign in:** a form card beside a midnight panel saying what works without an account, with the street drawing.
  - **404:** a large maroon 404 and the street drawing.
- **Colour:**
  - Two-colour blended washes of the palette (sky→mint, warm→plaster, warm→accent-soft, midnight→midnight-2).
  - No one-sided glows or radial light blobs.
- **References:**
  - Pattern searches on Dribbble and Pinterest (real-estate about pages, help-centre FAQ layouts, split OTP sign-in screens, host-onboarding intros) were used for layout patterns only: bento promise grids, floating FAQ cards, split sign-in with a brand panel.
  - Most shots could not be opened directly, so no single design was followed.

The shared page heading and lead enter in sequence. Reduced motion renders both in their final positions immediately. Use a single existing tint or the midnight background behind the Dhaka illustration.

## About, Safety and Help · 12 December 2026

- A renter needs to understand the promise, see the checks, find an answer or report a problem.
- Pair the costs with the promise on About. Use dates as the spine of Safety. Group Help by question topic.
- Prefer ruled sections and native disclosures. Keep the existing report form and anchor links.
- Use existing brand tokens, Bengali type, navy and off-white with a single visual focus per section.
- Preserve loading, empty, offline, unavailable and sample states. Check keyboard navigation and both languages on phones.

Patterns reviewed from [Design Monks · About](https://www.designmonks.co/about), [Dribbble · Trust Center](https://dribbble.com/shots/19126815-Trust-Center), [Dribbble · Help Centre](https://dribbble.com/search/help-centre-page), [Design Monks · Contact](https://www.designmonks.co/contact), [Design Monks · Dwelio](https://www.designmonks.co/projects/dwelio-a-modern-real-estate-experience). Reference assets stay on the original sites.
