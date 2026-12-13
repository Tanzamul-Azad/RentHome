# Landing

**Job:** in one scroll, show a renter that bharaghor lists real, currently vacant places with their full cost, and get them into search (or an owner into the list flow).

**Users:** students and young job holders near Rampura and Banasree; owners with a free room.

**Route:** `/[lang]`; `/` redirects to `/en` (English is the default, ADR 0006). A port of the approved prototype `prototype/v4-blend.html` with the same chapter order, linked sample data and a refined 3D scene.

## Sections, in the order users ask

| # | Section | User question it answers | Pattern chosen | Notes on the port |
|---|---|---|---|---|
| 1 | Hero | Can I find something for me here? | Full-bleed aerial video, rotating To-Let word, live Dhaka clock, search card straddling the edge | The search form sends the selected type, area, monthly budget and audience to `/search`. Its native controls also work before hydration. Area, Budget and For are segments of one bordered bar, each with an icon, a label and its value. On phones the icon sits small beside the label. The open list is drawn in CSS (`appearance: base-select`): a rounded white panel, 44 px rows, the chosen row on sky with a check. Browsers without that support keep their own picker, and no JavaScript is added (founder review, 13 Dec 2026). Bangla puts the rotating phrase first ("লুকানো অগ্রিম / বাদ দিন।") so the sentence reads naturally |
| 2 | Deck | What is free right now? | Stack and fan on wide screens, swipe row on smaller screens, category selection and filtered link to results | Up to five distinct sample covers with confirmation times, monthly and move-in figures, and a link to each listing |
| 3 | Statement | Can I trust it? | Words fill in as you read | As prototype |
| 4 | How we check | How do you check? | Scroll-driven furnished building (three.js), four steps | `building3d.ts` drives the scene and `architecture.ts` builds the interior, local materials and geometry batches |
| 5 | Window | What is it like inside? | Zoom into one lit window, into a room, with evidence pins | As prototype |
| 6 | Areas | Where are rooms free, and how far from campus? | Campus chips, area rows, MapLibre map with approximate zones and moved dots | Counts come from the same sample listings search shows; map pins never mark a building |
| 7 | Budget | What will it cost in total? | Live calculator: rent + bills + two months' advance | As prototype |
| 8 | Voices | Did it work for people like me? | Story cards on a midnight panel: a photo of the place beside the quote, the person's initial and role, a dated "Moved in" chip; swipe or step | Real quotes only, each with written permission (`publishedVoices` in `voices.ts`). While that list is empty, production renders no section; development shows labelled samples. No star ratings or counts. |
| 9 | Owners | How do I list? | Three steps and an example SMS exchange about availability | The CTA opens `/list`. The listing shows the owner's latest confirmation date. |
| 9b | Pricing | What does it cost, and what do I get? | Two white "Free" plan cards (renters, owners), each with an example of its dated check chips, and one midnight **Owner Pro** card: "Coming soon", "Price announced at launch", four extras, a sample of how a boosted place shows (Sponsored beside the freshness chip), and "Tell me when it opens" | ADR 0008. No invented prices. The renter card's CTA is "Create a free account" (/signin) and the owner card's is "List your place free" |
| 10 | FAQ | What do people ask first? | Topic filter, smooth open and close | Questions are the help page's FAQ, so both pages say the same thing; "Open help" links to `/help` |
| 11 | Footer | Where next? | CTA, trust list, link columns, language switch | Every link goes to a real page; Terms, Privacy and Cookie links were dropped until those pages exist |

## Bold moment

The "How we check" chapter: the building assembles, free rooms light up, the camera enters one flat and its full cost slides out.

## States

Below 1024 px, a 44 px language switch sits beside the listing action on the first screen. Both language controls submit the current hero choices to the translated landing. Its form reads the URL, including an explicitly unrestricted budget or audience. With JavaScript completely disabled, the browser still submits the choices and opens the new language. Next.js displays the default form from the static shell in that mode.

The landing uses the same five bottom tabs as the other public pages. The hero reserves their height, the verification chapter captions clear them, and the footer scrolls fully above them, including space for the device's home indicator. At 1024 px and above, the desktop header supplies navigation.

- **Reduced motion or Save-Data:** every section visible at rest; no video, WebGL, smooth scroll or preloader.
- **No WebGL / map failure:** the 3D chapter shows a still photo (`no-3d`); the map card hides (`no-map`).
- **Loading:** on a first visit phones show a slim progress bar above the usable hero. The desktop cover releases independently within 2.4 seconds if hydration stalls. The local poster is present in the first HTML.
- **Sample data:** the footer says listings, dates and prices are sample data.

## Architectural detail pass

1. Keep the four existing beats and the camera centred on the room that opens.
2. Make the furnished cutaway the focal point, with warm timber and cooler daylight.
3. Retain the warm canvas, midnight typography, real photographs and dated evidence.
4. Reuse the Three.js floors and hinge, batch stationary geometry and reuse materials.
5. Keep a local material fallback, the static chapter and reduced-motion controls.

The cupboard-style hinge reveals a furnished illustrative room. The bed, desk, lamp and curtain have separate geometry, so the angle changes naturally as the camera approaches. The local material layer keeps plaster, concrete and asphalt visible during a CDN outage. Optional Poly Haven scans and environment lighting can refine it once available. Fixed parts sharing a material are batched within each moving group. A single timeline controls both camera and captions. At normal motion check the chapter forwards and backwards, including phones above the bottom tabs. Keep this model separate from listing photos.

The first five sample covers use distinct interior shots. Shared-space and laundry images belong in the gallery. Use the same small-image retry and localized missing-photo treatment on the landing and in search.

## Catalogue review · 12 December 2026

- Keep the aerial search and building. Use the original fan on wide screens and a swipe row on phones, with up to five different covers across the rental types. A category choice also sets the catalogue destination.
- Give photography the most space. Keep the existing text hierarchy and avoid a second decorative frame.
- Use the current navy, off-white, display type, Bengali face and image radii.
- Reuse ListingPhoto, the shared transition, cost formatting, existing filters and native dialog.
- Preserve the layout while loading. Keep missing images explicit, partial totals marked, sample notices visible and navigation usable when requests fail.

References reviewed for patterns only. [TripBooking](https://www.tripbooking.ai/) carries the selected destination into results. [Windy Terrace](https://sharetrip.net/hotel-deals/windy-terrace/HSTHC050d4e45bf2d4cb8a71dd7ef61908396) shows five views and a photo count. [Havenlist](https://dribbble.com/shots/27841231-Property-Details-Page-for-Real-Estate-Platform-Havenlist) keeps the selected photo recognisable. [Homely](https://www.pinterest.com/pin/1108378158346843198/) pairs mobile discovery with map and details. [HouseMade](https://dribbble.com/shots/27622383-HouseMade-Real-Estate-Property-Details-Page) groups essentials with the next action. No reference assets imported.

### Return to the original entry and add feedback

- Keep the full-height hero and restore staggered cards that gather and fan out. Keep category controls and the total cost information.
- The fan is the visual focus. Remove the duplicate photo wall and the outdated coming-soon footer.
- Use the existing display and Bangla type, surface, ink, accent and plaster tokens.
- Follow the [original deck](../../../prototype/v4-blend.html) and the single-quote composition in the [inspiration notes](../INSPIRATION_NOTES.md). TripBooking's review section suggests placement only. Use a single labelled writing area with local actions until real reviews are available.
- Support reduced motion, no scripts, empty notes, saved notes, blocked storage and clipboard failure. No personal details, invented quotes or review counts.

## Voices references (13 Dec 2026)

- [Alivio testimonial section, Illiyin Studio](https://dribbble.com/shots/27545886-Alivio-AI-Powered-Smart-Home-Platform-Testimonial-Section): pairs each quote with a photo of that person's home. We use the photo of the place they moved into.
- [Makora Studio testimonials](https://dribbble.com/search/testimonial-section): a horizontal row of tall cards with arrows. We use a snap track with a dimmed next card and step buttons.
- [PhishAI testimonials, Illiyin Studio](https://dribbble.com/shots/27530480-PhishAI-AI-Cybersecurity-Website-Testimonial-Section): dark studio ground with light cards. We use a midnight blend panel, not a spotlight glow.
- [Testimonial section, Muhammad Talha](https://dribbble.com/shots/27783408-Testimonial-Section): a focused centre card with side cards quieter. We use the opacity of the cards that are not active.
- An editorial quote-and-photo split, from the same search: one large quote and one photo per story.

Rules kept: there are no invented quotes in production and no ratings or user counts. The date chip states the move-in month, not a review score.

## Header (13 Dec 2026)

The landing no longer has its own header. It renders the shared `SiteHeader` as a floating glass pill (`variant="float"`), with the same logo, links (Find a place, Saved places, Pricing, How we check, Help), language switch, "List your place" and Sign in as every other page and both dashboards.

On the landing, the language switch submits the hero search to the other language, so choices not yet sent carry over.

Pricing references:
- [Pricing sections on Dribbble](https://dribbble.com/tags/pricing-section): two calm tiers with one emphasised tier.
- [Pricing plans on Dribbble](https://dribbble.com/tags/pricing_plan): a "coming soon" ribbon on the emphasised tier.
