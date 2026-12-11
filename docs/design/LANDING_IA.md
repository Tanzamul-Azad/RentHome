# Landing page: who comes, what they look for, and where they find it

Prototype: `prototype/v4-blend.html` (V2 base + V1 full-screen video hero + V1 window chapter + V3 gallery + new 3D chapter).
Date: 11 Dec 2026. Status: exploration, not yet an approved Figma frame.

## 1. Who arrives and what they ask, in order

| User | Their questions, most urgent first |
|---|---|
| Student, woman | Is there a free seat near my campus within budget? Is it women-only? Is it real and current? What do I pay to move in? What is it like inside? Is the area safe? How do I contact without sharing my number? |
| Student, man | Free seat or mess near campus, within budget? Real and current? Move-in total? Meals and rules? |
| First-job holder | Room near my office commute? Privacy and attached bath? Total cost? Real and current? |
| Owner or caretaker | How do I list? Is it free? How much effort each week? Who sees my number? |

## 2. Section map (V4 order)

| # | Section | Question it answers | What is on it |
|---|---|---|---|
| 1 | Hero | "Is there something for me?" | Headline "Skip the [To-Let hunt / broker runaround / hidden advance]." naming the three pains; one sentence (near campus, visited, dated, full cost); search: type (seat/room/mess/flat), near, budget, **for (women/men)**, move-in. Video: aerial Dhaka at sunset (Pexels 39790832, 5.2 MB desktop / 1.7 MB phone); kept over resort-style stills so the page stays about Dhaka, and it works unchanged when flats and sales are added |
| 2 | Confirmed this morning | "What is free right now?" | Card deck: photo, true monthly total with basis, area + commute, freshness, evidence on hover |
| 3 | Statement | "Why trust this?" | One sentence on the method, no numbers |
| 4 | How we check (3D) | "How do you check?" | Clay model of a Dhaka block: floors stack in, free rooms light up, the camera flies into one flat and its wall opens ("Owner confirmed 6 h ago"), then the floors split and that flat slides out with its move-in cost |
| 5 | Window | "What is it like inside?" | Zoom from city into a real room, evidence pins on the photo |
| 6 | Areas + map | "Where are rooms free, and how far from my campus?" | Campus picker (EWU, BRAC, UIU), area rows with minutes at 9 am and status (Live / January / Later), and a 3D map of the real streets: area zones, shifted sample dots, campus pins, the campus-to-area line with minutes |
| 7 | Budget | "What will it cost in total?" | Rent slider, move-in total, rent + bills + advance bars |
| 8 | Photographed as it is | "Are the photos honest?" | Three columns at different speeds |
| 9 | For owners | "How do I list?" | Three steps, WhatsApp CTA, the weekly SMS check |
| 10 | FAQ + footer | Remaining doubts | 11 questions in 4 topics (Renting, Money, Safety, Owners) with a topic filter, "Ask on WhatsApp" card, FAQPage JSON-LD. Footer: 4 trust promises, brand + WhatsApp, link columns, "Coming next" line (family flats, then rent and sale), legal |

Nav follows the same order: Rooms · How we check · Areas · For owners, with one action (List free).

## 3. Still missing (needs product data or decisions)

- Per-card "For women / for men / family" label and house rules (gate time, guests, meals). Search has the filter; cards do not show it yet.
- ~~Approximate-area map~~ Done in V4: area zones and dots moved up to 200 m; no home pin.
- Safety signals for women (owner-verified, area notes) without inventing claims.
- Office commutes for job holders (Gulshan, Motijheel) beside the campus picker.
- Bangla version of every string (house rule: Bangla is the default).

## 4. House-rule audit of V4 (rent-a-home-design skill)

**Fixed in this round**
- Removed the decorative radial gradient blobs (rule: gradients only from the scene).
- Removed the invented "23 confirmed this morning" count; footer says listings are sample data.
- Gallery captions no longer claim places we have not verified.
- Loops cut to what is allowed: scroll cue and marquee removed, window glow 3 cycles, grain static, touch lens drift 3 cycles.
- No tracked all-caps labels.
- Width animations replaced by transform (cost bars, inline photo pills); page tint changes by opacity at 320 ms with the house easing.
- 3D loads after first paint, pauses off-screen, is skipped for reduced motion and Save-Data (photo fallback).
- Campus chips and nav button are 44 px tall.

**Passes**
- Prices show a basis and the move-in total. Evidence chips name the check and date. Freshness is on every card.
- No exact address, pin or phone. One expressive headline device per section (serif italic). Max two hero actions.
- No horizontal scroll or text overlap at 390, 768, 1024 and 1440 (RAH_AUDIT). No console errors.

**Conflicts between the house rules and what was asked for the landing page (decision needed)**

| House rule | V4 today | Why |
|---|---|---|
| Durations 120/200/320 ms, one easing | Intro, reveals and pinned chapters run 0.8–2.4 s | "Fully cinematic, rich feel" |
| No fade-in on every section | Every heading and text reveals | "Every text should reveal" |
| Card hover: 1–2 px lift only | Cards tilt with a cursor spotlight; images zoom | "Cards with proper motion" |
| Animate only opacity and transform | Hero frame, window mask and image reveals use clip-path; fades use blur | Mask reveals are the cinematic moments |
| No scroll-jacking | Smooth scroll (Lenis) and pinned chapters (deck, window) | Scroll-driven story |
| Only pulse and skeleton loop | Hero video loops | Full-screen video hero chosen from V1 |
| Hero: building cut-out, search straddling the edge | Full-bleed video, search inside the frame | Chosen from V1 |
| Approved faces | Instrument Serif is not in the approved list (General Sans is) | Premium italic accent from V2 |

Suggested resolution: write a **landing-page motion exception** into DESIGN_DIRECTION (landing only, never in app screens, everything visible at rest under reduced motion). The alternative is to tone V4 down to the strict rules.

**Not run yet:** axe, Lighthouse (LCP, CLS, JS budget), `impeccable detect`, Figma comparison, Bangla pass.


## Real-site states (asked by the founder, 11 Dec 2026)

| State | Landing page | App screens (to build) |
|---|---|---|
| Loading screen | Short branded preloader, first visit per session, real progress, max 1.6 s | Not used; content-first with skeletons |
| Skeletons | Media boxes shimmer until their image loads | Card, listing and chat skeletons in the shape of the real content |
| Paging | Deck links to "See all rooms" | Search results: 20 per page, page number in the URL, "Show 20 more" plus page links, scroll position kept on back |
| Empty / error / offline | Map and 3D fall back to the list and a photo | Designed empty, error and offline states for every list |

## Pages after the landing (plan, 11 Dec 2026)

Build in the same prototype system, in this order, before moving to production code:

1. Search results: the "See all rooms" and hero search target. Filters, 20 per page, map toggle, empty and error states.
2. Listing detail: photos, confirmed date, full monthly cost, rules, approximate area map, visit request.
3. Owner listing flow: the "List your place" target (3 steps, phone-first).
4. Trust and safety, About, Help: short text pages that the footer links to.

Figma is optional here: the design lives in code, so a Figma round trip adds cost without adding decisions. Use Figma only for handoff screens if a separate developer needs them.
