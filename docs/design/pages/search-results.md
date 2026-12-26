# Search results

**Job:** show which places are vacant right now and what each one really costs, so a renter can shortlist 2–3 places in a minute.

**Users:**
- Rafi, a student looking for a seat or mess under ৳6,000.
- Nusrat, a student who needs a female-only seat.
- A young job holder looking for a room.

**Route:** `/[lang]/search?type=&area=&max=&women=&men=&by=&has=&sort=`. Every filter lives in the URL, so a search can be shared and the list renders on the server with no client JavaScript.

## Sections, in the order users ask

| # | Section | User question it answers | Pattern chosen | References |
|---|---|---|---|---|
| 1 | Top bar | Where am I, and can I change language? | Slim bar: wordmark, a compact search summary pill (area · type · budget), "List your place", bn/en switch | Airbnb results header (pill summary); Krakow rentals (Dribbble) |
| 2 | Filter row | Can I narrow this to what I need? | Three levels (founder review, 13 Dec 2026). (1) The **type segmented control**, with a quiet **sort** menu apart on the right. (2) A **bordered search bar** with Area, Budget and Who can stay as labelled segments, plus a **Filters** button that opens a right-hand drawer (bottom sheet on phones) holding every filter, including move-in date and amenities. (3) **Applied** date and amenity filters as navy-outlined chips, each with ×, and "Clear all". Before this, eleven look-alike chips sat in one row with no main control. | Airbnb and Zillow (search bar plus one Filters panel); Krakow rentals (outlined active chips); Bikroy (budget in taka steps) |
| 3 | Results header | How many are actually free, and how fresh? | Big, light count ("১২টি জায়গা এখন খালি" / "12 places vacant now"), then one line saying how recent the oldest confirmation in the list is. A plain sentence, not a stat card. | Dribbble "real estate map listing" (Nasim: big light "34 listings" header) |
| 4 | Result list | Is it real, current, and what does it cost? | **Horizontal card**: photo left (4:3); right side has freshness first, then the **true monthly total** (large, light, tabular) with its breakdown line (rent + service + utilities, unknown parts marked "unknown"), the move-in cash, then evidence chips with check names and dates, and Dhaka-reality icons (gas, IPS, lift, women only). A 1 px border change on hover, no scale. | Zillow / Idealista list rows; prototype rooms deck (freshness tag, evidence chips); MASTER_PLAN N2, N3 |
| 5 | Map | Where roughly, and how far from campus or work? | MapLibre on the right (40%), sticky. **Approximate area circles only, never pins at a building.** Each circle shows the lowest total in that block. Hovering a card highlights its block; clicking a block highlights its cards. | Krakow rentals (one accent for price and map), Opendoor (price markers), DESIGN_DIRECTION §5 (list + map split 60/40) |
| 6 | Sample notice | Is this real data? | While data comes from fixtures, a small, quiet line says the listings are samples for design review. It is removed when the API is connected. | House rule: never pass sample data off as real |

## Bold moment

The **true monthly total** on every card: a large, light number with the breakdown line right under it. Competitors show "Negotiable" or the rent alone. This number is what sets the page apart, so nothing else on the card competes with it: no gradient, no badge colour, no animation.

## States

- **Default:** list plus map.
- **Loading:** card skeletons with the same geometry (no layout shift); the map area shows a calm tint until tiles load.
- **Empty:** says which filter removed everything and offers a one-tap link that drops the most restrictive filter.
- **Error:** a plain-language line and a retry link.
- **Offline:** the page keeps the last HTML; the map shows "Map needs a connection".
- **Unknown values:** "Utilities unknown" is shown inside the breakdown line and never silently dropped. The total is then labelled "from ৳…".

## Phone (by the phone agent)

Below 768 px (checked at 390×844 and 360×780, bn and en); 768 keeps the chip row and the horizontal card, and gets the Map pill.

- **Gutters and header:** 16 px gutters and a 56 px header below 768 (24 px and 64 px from 768 up).
- **Filter rows:**
  - Row 1 is the type segmented control, full width with equal segments. It scrolls sideways only if a label ever outgrows it.
  - Row 2 has a **Filters** button on the left, outlined in navy with a count badge when filters are on (screen readers hear "Filters, 2 on"). On the right is a compact **sort** menu: an icon stands in for "Sort:", which stays for screen readers. It is the same native `<details>` menu as on desktop, with no JS.
- **Filter sheet:**
  - A native modal `<dialog>` that slides up (transform only, 320 ms; instant under reduced motion).
  - The page behind does not scroll and is inert, so focus stays in the sheet.
  - Escape, the backdrop and the close button all close it, and focus returns to the Filters button.
  - Area and budget are radio chips, and "Must have" holds women only plus gas line, IPS and lift. All are 44 px chips with a visible focus ring.
  - The sticky footer has "Clear all" and **"Show N places"**. The sheet holds its choices in client state and navigates once on Show.
- **How N is counted:**
  - The sheet asks `GET /v1/listings/count` as its choices change, so the number on the button is the number the list shows.
  - Once the API exists, this becomes a count endpoint.
- **Card:**
  - Single column with the photo on top (4:3) and the freshness chip on it. The body follows below in the same order.
  - The true monthly total stays the large, light number with the breakdown right under it.
- **Map:**
  - A floating **Map** pill sits at the bottom centre: 48 px tall, above the safe area, shown below 1024 px only when there are results.
  - It opens the map full screen in a modal dialog, and MapLibre loads only on the first open. A **Close map** pill sits at the same spot, raised above the attribution line.
  - Choosing a block closes the map, jumps the list to that block's card and outlines the card in navy.
  - On touch screens the zoom buttons are 44 px.
- **List end:** the list ends with 112 px of bottom padding below 1024 px, so the last card clears the pill.
- **Fold framing:**
  - At 390×844 the heading, freshness line, sample notice, the whole first photo and the card's total show above the pill.
  - At 360×780 the two-line heading pushes the total under the pill. A 2rem heading below 768 would fix this; that is noted for the desktop owner.

## Phase A additions (page 2 of PAGES_PLAN, 11 Dec 2026)

Route grows two parameters: `unknown=1` (include places whose monthly total is only a lower bound) and `shown=40` (how many results are open). Filter links drop `shown`, so a new search starts at the first 20.

| # | Section | User question | Pattern chosen | References (patterns only) |
|---|---|---|---|---|
| 3 | Results band | "How many, how fresh, and can I stop checking every day?" | The results header sits in a soft sky→mint band (never-dull ground; cards stay calm on the canvas). Left: count, freshness line, sample notice. Right: **Alert me about new places like these**, a secondary button with a bell. When on: "Alert on · daily by SMS" with a link to change it. | Zillow and Redfin "Save search" (one button by the results count, two frequencies: instant or daily) |
| 3b | Unknown costs | "Did the budget filter hide places I might afford?" | Only when a budget is set and places were left out because a monthly part is unknown: one line under the freshness line, "3 more places might fit, but their utilities are unknown. Show them", which adds `unknown=1`. When on, those cards say "from ৳…" (existing rule) and the line offers to hide them again. | MASTER_PLAN §10.1 ("include listings with unknown utilities") |
| 4 | Card: save | "Can I keep this one for later?" | Heart button (44 px) on the photo's top-right corner, `aria-pressed`, label names the place. Optimistic fill with a short scale pop (transform only), "Saved" toast; removing gives "Removed" with **Undo**. Signed out: a small dialog, "Sign in to save places", then sign-in with `next` carrying the intent; the place is saved on return. | Airbnb wishlist heart (corner of the photo, instant fill, toast) |
| 4b | Card: why it matches | "Why is this one here?" | Only when filters are on: one quiet line with a check, listing the filters it meets, budget first with the headroom ("৳900 under your budget · women only · gas line"). No line without filters: the card already shows freshness and commute. | MASTER_PLAN §10.4 ("why this matches") |
| 7 | Show more | "Is that all? Can I see more without losing my place?" | Under the list: "Showing 20 of 57" and **Show 20 more** (a real link to `?shown=40`, works without JS, keeps scroll). With JS, focus moves to the first new card and a polite live note says "20 more places shown". New cards rise in once (opacity and transform, off under reduced motion). No infinite scroll. | PAGES_PLAN §4.3; Baymard list-and-map split view research |
| 8 | End of list | "Now what?" | "That's every place that matches." with the alert button again and a link that drops the most restrictive filter (same rule as the empty state). | PAGES_PLAN §4.3 |

**Dialogs:** alert setup (the search as a sentence, how to reach you: SMS and/or email, only the channels the account has; how often: as they come or once a day; "Turn on alert"), sign-in prompt (for save and alert, says why an account is needed and that nothing else is asked). Both are Radix dialogs loaded only when opened.

**Intents after sign-in:** `?save=<id>` and `?alert=1` on the return URL; the page finishes the action, then removes the parameter with `router.replace` so Back and refresh do not repeat it.

**Back to results:** the page keeps its URL in session storage (`findspace.results`) for the listing page's "Back to results" (page 3).

**Endpoints (mocked until the API):** `GET /v1/me/saved`, `PUT /v1/me/saved/{id}`, `DELETE /v1/me/saved/{id}`, `GET /v1/me/alerts`, `POST /v1/me/alerts` (Idempotency-Key on the writes).

**States added:** saving (heart filled, button busy), save failed (heart rolls back, toast says so), signed out (prompt), alert on, alert failed (inline in the dialog, input kept), show-more loading (button busy, list stays), end of list.

**Budget:** the save and alert code is small and loads with the page; the dialogs, the API client (Zod) and the saved list load only when needed. Initial JS stays under 170 KB.

## Review

Phase A build, 11 Dec 2026.

- **Widths:** 1440 and 1024 (main agent), 860, 768, 390, 375 and 360 (phone pass), in bn and en. No horizontal scroll at any of them, including with each dialog open.
- **axe** (WCAG 2.1 A/AA) in the Playwright tests: results, results in Bangla, the sign-in prompt, the alert dialog and the phone filter sheet. No violations. Lighthouse is not installed; vitals were measured with a throttled Playwright run instead (STATUS.md).
- **Keyboard:** "Show more" moves focus to the first new card; dialogs opened from code (sign-in prompt, alert) return focus to the button that opened them; the filter sheet returns focus to "Filters".
- **Checklist** (`review-checklist.md`), items not plainly met:
  - *One gradient surface per screen:* the results band and the end-of-list block both use a soft two-colour wash (the never-dull rule, PAGES_PLAN §5 asks for the tinted band). They are a full list apart, so one viewport never shows both. Waived.
  - *Blur placeholders:* card photos come from a remote host and have none; the photo box has a fixed aspect ratio and a tinted background, so nothing shifts (CLS ≤ 0.004). Revisit with the API's media CDN.
  - *Native-speaker read of the new Bangla strings:* not done yet; the founder should read the `search.alert`, `save`, `prompt`, `why`, `more` and `unknown` strings in `bn.json`.
  - *Signed-in first paint:* the alert button shows "Alert me…" until the person's alerts load, then "Alert on" if one exists. Accepted: the page is cached for everyone and the switch is a single line.

## Filter and map behaviour

The landing submits `audience` through a native select. Search normalizes it to one of `women=1`, `men=1` or neither. `by` is an inclusive move-in day in Dhaka. The phone count, alert description and results use the same filters. A grouped price or a single partial price reads “from” in the marker and its accessible name. When tiles cannot load, offer retry and the same block links. Choosing a block opens enough results to reach it.

## Listing presentation

Use the warm page background with a thin divider between results. The photo and save control lead the row. Give the place name, commute, monthly figure and move-in cost distinct lines. Keep checks with their dates and small ticks in the text flow. Show amenities without surrounding each one with another pill. Use more line height and normal letter spacing for Bangla. Keep the alert action and sample disclosure next to the result count.

## Catalogue review · 12 December 2026

- Keep the horizontal rows and URL filters. Put the phone map beside the alert action so it cannot obscure prices.
- Give photography the most space. Keep the existing text hierarchy and avoid a second decorative frame.
- Use the current navy, off-white, display type, Bengali face and image radii.
- Reuse ListingPhoto, the shared transition, cost formatting, existing filters and native dialog.
- Preserve the layout while loading. Keep missing images explicit, partial totals marked, sample notices visible and navigation usable when requests fail.

References reviewed for patterns only. [TripBooking](https://www.tripbooking.ai/) carries the selected destination into results. [Windy Terrace](https://sharetrip.net/hotel-deals/windy-terrace/HSTHC050d4e45bf2d4cb8a71dd7ef61908396) shows five views and a photo count. [Havenlist](https://dribbble.com/shots/27841231-Property-Details-Page-for-Real-Estate-Platform-Havenlist) keeps the selected photo recognisable. [Homely](https://www.pinterest.com/pin/1108378158346843198/) pairs mobile discovery with map and details. [HouseMade](https://dribbble.com/shots/27622383-HouseMade-Real-Estate-Property-Details-Page) groups essentials with the next action. No reference assets imported.

## A wide page of equal cards · 26 December 2026 (founder review)

The founder saw empty space at the sides, cards of different sizes for no reason, cards that were too long, and generic options. This replaces the rows described above.

- **The page uses the width it has:** 1440 px of content, up to 2320 px on very wide screens, with the map beside the results.
- **Every card is the same size.** Nothing is larger unless it says why. 24 places at a time, which fills rows of two, three and four.
- **The photo is bigger than the words:** square, melting into the card's own ground. On it: who it is for, and how fresh it is.
- **Only what decides a click:** monthly total, what and where, the journey, three features as icons and how many more, and the strongest dated check. The bill, the other checks and the rest are on the place page.
- **Two actions on the card:** save, and message the owner.
- **Our own icons** (`components/home-icons.tsx`) on the type tabs, the filters, the cards and the place page.

Patterns looked at: [Baymard on the split view](https://baymard.com/blog/accommodations-split-view), [Flatstep search results](https://dribbble.com/shots/15062029-Flatstep-search-results), [Rentier](https://dribbble.com/shots/17873008-Rentier-platform-for-apartment-rentals). No asset or layout was copied.
