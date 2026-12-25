# Listing detail

**Job:** let a renter decide whether to contact the owner: is it real, current, what does it cost in total, and where roughly is it.

**Users:** renters arriving from search, the landing deck or a shared link.

**Route:** `/[lang]/listing/[id]`. Unknown ids show "This listing is no longer here" with a way back to search.

## Sections, in the order users ask

| # | Section | User question it answers | Pattern chosen |
|---|---|---|---|
| 1 | Gallery | What does it look like? | Large first photo that morphs from the search card (view transition), then the rest |
| 2 | Title and freshness | What and where, and is it still free? | Category in block, "Confirmed … ago" chip |
| 3 | Cost panel | What will I pay each month and to move in? | Monthly total with breakdown; unknown parts say "unknown" and the total reads "from …, a month" |
| 4 | Evidence | Who checked it, and when? | Evidence chips with the check's name and date |
| 5 | Features and commute | Does it fit my day? | Feature list, commute minutes |
| 6 | Area | Where roughly? | Block and area only; never an address or pin |
| 7 | Contact | How do I reach the owner? | Sample places explain that messaging and phone numbers are unavailable. The phone bar links to the cost breakdown. Live contact will require sign-in and consent. |
| 8 | Nearby | What else is free near here? | Up to three cards from the same area |

## States

Skeleton while live data streams; not-found page; error boundary; unknown values labelled, never zero.

The results link carries the filters and number of open results from the card. A direct listing link offers places in the same area. The gallery supports swipe, keyboard scrolling and 44 px arrow buttons on phones.

The gallery caption names the current photo and its position in both languages. The same save heart used on results sits in the top corner. Saving while signed out returns to this listing after sign-in. Opening a listing from the shortlist or comparison preserves the pair, sort and open count on the return link.

When a large photo fails, the gallery tries the small card rendition once. If both fail the frame keeps its aspect ratio and shows a localized message. The adjacent photos and their controls remain usable.

The compact Costs, Checks and Area links sit below the availability and evidence summary. Each moves keyboard focus to a target that clears the sticky header. This adapts the overview, features and location grouping in the [detail navigation reference](../INSPIRATION_NOTES.md#follow-up-ideas-from-the-frontend-review-12-dec-2026) to the questions renters ask here.

## Viewer, sharing and reporting

The full-screen viewer opens on the current photo. Buttons, horizontal swipes and arrow keys change photos. Escape or Close returns to the same image in the strip. Share opens a selectable public URL with Copy and optional system sharing. Query parameters and fragments stay private.

Expanding Area loads a block circle and offers an area search if the map fails. Report carries the public ID into `/help?listing=…#report`. The demo receipt links back to the listing.

## Catalogue review · 12 December 2026

- Lead with one room and up to four other views beside the cost breakdown. Let a tap open that exact photo. Use one swipe track on phones.
- Give photography the most space. Keep the existing text hierarchy and avoid a second decorative frame.
- Use the current navy, off-white, display type, Bengali face and image radii.
- Reuse ListingPhoto, the shared transition, cost formatting, existing filters and native dialog.
- Preserve the layout while loading. Keep missing images explicit, partial totals marked, sample notices visible and navigation usable when requests fail.

References reviewed for patterns only. [TripBooking](https://www.tripbooking.ai/) carries the selected destination into results. [Windy Terrace](https://sharetrip.net/hotel-deals/windy-terrace/HSTHC050d4e45bf2d4cb8a71dd7ef61908396) shows five views and a photo count. [Havenlist](https://dribbble.com/shots/27841231-Property-Details-Page-for-Real-Estate-Platform-Havenlist) keeps the selected photo recognisable. [Homely](https://www.pinterest.com/pin/1108378158346843198/) pairs mobile discovery with map and details. [HouseMade](https://dribbble.com/shots/27622383-HouseMade-Real-Estate-Property-Details-Page) groups essentials with the next action. No reference assets imported.

## Listing information · 12 December 2026

- A renter needs to check features and travel times after examining the gallery.
- Keep the large gallery and receipt. Order smaller details for scanning without more boxes.
- Keep the existing jump links, on-site checks and approximate location.
- Use existing brand tokens, Bengali type, navy and off-white with a single visual focus per section.
- Preserve loading, empty, offline, unavailable and sample states. Check keyboard navigation and both languages on phones.

Patterns reviewed from [Design Monks · Dwelio](https://www.designmonks.co/projects/dwelio-a-modern-real-estate-experience), [Dribbble · SolGuruz](https://dribbble.com/shots/26427422-Smart-Property-Management-Dashboard-UI), [Dribbble · Trust Center](https://dribbble.com/shots/19126815-Trust-Center), [Design Monks · Trackory](https://www.designmonks.co/projects/trackory-smart-shipment-intelligence). Reference assets stay on the original sites.

## Grounds and price head (14 Dec 2026)

The sections were plain text on one ground. Each kind of information now sits on its own ground, and neighbours differ:
- what we checked: a white card;
- the place: sky, with features and house rules as white chips;
- getting around and where it is: a white card;
- before you pay: warm, with maroon step numbers.

The price card opens with the full monthly total on midnight, the same "key figure on midnight" as the owner's head band. The breakdown, the move-in cost and the lister sit on white below it. The jump links are pills. App surfaces stay flat: no gradients.

## All details on one sheet (26 Dec 2026, founder review)

The card says little, so the place page says everything, once and in one place:
- **One sheet** (`listing-facts.tsx`) holds the facts with our icons, what the rent includes, who it suits and the house rules, every dated check, and the journeys. It replaces separate cards for each.
- **The cost bar** (rent, service, bills) stands above the rows of the bill in the price card.
- **Ways to reach the owner:** ask, plan a visit, and, when the owner allows it, the number or WhatsApp.
