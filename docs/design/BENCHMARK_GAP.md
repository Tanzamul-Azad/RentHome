# Landing page: benchmark gap analysis

Status: v0.1 (10 Dec 2026). This compares our landing prototypes (`prototype/v1-sky-editorial.html` and the following versions) with the products and sites we benchmark against. Sources are INSPIRATION_NOTES.md §1–§5 and the prototype QA pass.

## 1. Where the benchmarks still beat us

| Benchmark | What they do better today | What we do about it |
|---|---|---|
| **Airbnb** | Real inventory is the first screen; every row has a context ("Available next month in…"). | Keep the search card above the fold on every device (done). Add contextual rows on the results/home app screen, not more marketing. |
| **SpareRoom** | Live inventory count and commute search up front. | Show a live count only once it is real ("23 confirmed today"). Commute is now on every card ("12 min to EWU"). Next step: a commute picker in search. |
| **NoBroker** | Clear owner CTA under search; free listing via WhatsApp; video testimonials. | Owner CTA is in the nav and in chapter 6. Add "List free on WhatsApp" as a second owner button. Testimonials stay out until we have real ones. |
| **Zillow / Rightmove** | Map + list view. | Add a small static map peek to the areas chapter linking to the map view. |
| **Award-level sites** (Aureo, BRIXEN, Ferro) | Cinematic motion, but on luxury content. | We use the same craft (video hero, zoom-through window, wipe, hover reveal) on everyday Dhaka. They win on polish of the 3D renders; we win on reality. |

## 2. Where we are already ahead

1. **Proof with a date.** None of the benchmarks show "Owner confirmed 6 h ago" plus dated evidence chips on the card. This is our wedge, and the landing story is built around it (window chapter → poster-to-proof chapter).
2. **True move-in total** (৳18,600 example). Wise-style transparency; no BD competitor shows it.
3. **Seat / room / mess segmentation** in the first interaction, as NoBroker does with PG/Flatmates, plus female-only seats.
4. **Local commute anchors** (EWU, Gulshan 1) instead of generic "to campus".

## 3. Copy check (V1)

| Rule | Status |
|---|---|
| One idea per screen; at most one sentence of body copy | ✓ after the cut. The hero has no paragraph; chapters have one line. |
| Industry words a tenant uses (seat, mess, advance, gas line, IPS) | ✓ in cards and the cost block. "Advance (2 months)" matches Dhaka practice. |
| No fake numbers | ✓ All numbers are marked prototype examples. The "23 confirmed" count must come from data at launch. |
| Brand name | ✗ "Bhara·ghor" is a placeholder; naming is still open. |
| Bangla | ✗ English first by decision; Bangla pass later. Tiro Bangla + Hind Siliguri are already tested. |

## 4. Layout and spacing QA (V1)

An automated check (`prototype/shared/audit.js`) ran at 1440×900, 1280×720 and 390×844. It found no horizontal overflow, no overlapping text blocks, and no text under 12 px.

- **Type scale:** h1 = 101 px, h2 = 63 px, body = 16 px at 1440.
- **Above the fold:** the full search card fits on all three frames.

## 5. Colour

Keep Option E: navy ink, white/off-white page, maroon used only for the To-Let tag and strike-throughs, and green only for freshness.

Change made after review: the page now stays **light and blended**. The proof and owners chapters moved from navy to the off-white page. Dark appears only inside photos and video, so the page reads as one white, airy surface.

Optional next step: a warm plaster neutral (`#EFE9E1`) for one chapter (cost). It would stop the page feeling all-blue. To be tested in V3.

## 6. How we beat them (priority order)

1. **Make the proof interactive.** Hovering or tapping a card reveals what was checked and when (done). Next, a tiny "confirmation trail" sparkline on the card.
2. **Commute picker in search** ("near EWU / BRAC / Gulshan 1"). It moves us past SpareRoom's commute search for Dhaka.
3. **Real people, real rooms.** Once the pilot runs, replace stock room photos with our own on-site shoots (same grade as the hero). Listing photos are always real.
4. **Performance budget:** hero video at 1280 px on mobile, poster image first, `prefers-reduced-motion` respected (done). Target LCP under 2.5 s on 4G.
5. **WhatsApp owner path** next to "List your place".
