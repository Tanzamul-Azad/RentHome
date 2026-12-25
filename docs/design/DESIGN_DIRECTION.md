# Design direction

> Status: **v0.2 proposal** (v0.2 revised after the founder's reference board, INSPIRATION_NOTES §5: v0.1 was too flat and cautious). To be validated with a moodboard review and a 5-person preference test before anything is locked.
> Companion docs: [INSPIRATION_NOTES.md](INSPIRATION_NOTES.md) (competitor and reference teardown) · [RESOURCES.md](RESOURCES.md) (tools, libraries, licences) · project skill `.claude/skills/rent-a-home-design/`.

---

## 1. The one-paragraph brief

A bilingual (English default, Bangla one tap away) rental marketplace for students and young workers in Dhaka (seats, rooms, mess, sublets) whose whole promise is **"what you see is real and current."** The design has to feel **premium-crafted but about everyday Dhaka**: the layering, atmosphere and type of a top architecture-studio site, applied to six-storey buildings, rooftops, mess rooms and real students. Trust comes from _specifics on screen_ (dates, who checked what, the true monthly total), not from adjectives, badges or stock photos. It must look hand-made by a professional. The image is the hero, layers cross section boundaries, there are real depth and type contrast, and sizes vary on purpose. The landing page is cinematic; the app is calm and fast but still has depth.

---

## 2. How we avoid the "made by AI" look

The tells people notice, and what we do instead:

| AI tell                                                                | Our rule                                                                                                                                                                                                             |
| ---------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Everything is a box, the same box, often card inside card              | **Use structure without boxes**: whitespace, alignment and hairline dividers group content. Cards only for things you can tap as one object (a listing). **Never a card inside a card.**                             |
| One radius everywhere, or zero radius everywhere                       | A **radius scale with meaning** (§4.3). Pills for search and chips, soft 14 px for listing cards, 20–28 px for sheets and hero panels, circles for avatars and the freshness dot. Nested radius = outer − padding.   |
| Centred hero, tracked CAPS eyebrow, three feature cards, gradient blob | **Image-led hero**: a real Dhaka building cut-out rising out of a sky-to-white fade, with the search card **straddling** the hero's bottom edge. No eyebrows, no three-card row, no decorative blobs.                |
| Boxes stacked in a column, none touching                               | **Layers cross boundaries** (§4.6): search card over the hero edge, listing cards over a colour band, product UI floating on photos, leader-line callouts pointing into photos.                                      |
| Purple→blue gradient, glows, glass everywhere                          | Gradients come **from the scene**: sky → white fade masks, dusk haze, midnight studio light. No neon glow, no purple, no blobs. Glass only for overlay controls on maps and photos.                                  |
| Inter for everything, bold 700–900 headings                            | Deliberate pairing (§4.2), mostly 400/500 weights. On landing headlines, **one expressive device**: a word set in the To-Let tag highlight, or one serif-italic phrase. Big numbers are large and _light_, not bold. |
| Uniform grid of identical cards                                        | **Mixed sizes**: bento dashboards, photo collages, one large plus two small.                                                                                                                                         |
| Emoji icons, mixed icon sets                                           | Lucide at one stroke + our **custom Dhaka icon set**.                                                                                                                                                                |
| Fade-up on every section, hover-scale on every card                    | App: **one** moment per screen. Landing: **one designed moment per chapter** (§7), each different (drawing-to-photo reveal, annotated photo, live calculator). Micro-interactions only where they give feedback.     |
| Invented stats, fake testimonials, stock smiling people                | **Only real numbers** (live counts once we have them), real photos from our own shoot, real quotes with consent. Before launch, show the _method_ (how verification works), not fake proof.                          |
| Hype copy ("seamless", "revolutionary", "unlock")                      | Plain Bangla and English. Specific verbs. ("৬ ঘণ্টা আগে মালিক কনফার্ম করেছেন" / "Owner confirmed 6 hours ago".)                                                                                                        |
| Every screen equally loud                                              | **Boldness in one place per screen.** Everything else stays quiet.                                                                                                                                                   |

**The professional workflow (non-negotiable):** for every screen, a designer collects 5–10 references (§6), sketches 2–3 layouts by hand or in low-fi Figma, picks one in review, then builds hi-fi in Figma with our tokens. AI tools help _implement_ an approved Figma design and _audit_ the result; they do not invent the layout.

---

## 3. Brand concept: "The honest To-Let"

Dhaka's walls are covered with hand-painted and hand-written **To-Let** signs. They are the city's real rental marketplace. Our brand **upgrades that sign**: same familiarity, now with a date, a checked owner and a true price.

- **Signature element 1: the To-Let tag.** A small tag shape (a rounded rectangle with a punched hole, like a hanging sign) used for freshness ("৬ ঘণ্টা আগে কনফার্ম" / "Confirmed 6 h ago") and on the QR board. It is the only decorative shape we repeat.
- **Signature element 2: the freshness pulse.** A small dot that breathes slowly _only_ for units confirmed in the last 24 h (stops after 3 cycles; static under reduced motion). Colour encodes age: fresh / ageing / needs re-check.
- **Signature element 3: Bangla lettering.** The wordmark and hero headlines lean on **big, well-set Bangla type**. Commission a letterer for the logo (not AI).
- **Photography:** real Dhaka in morning light. Lanes, rooftops, mess rooms, students with their own things. Faces only with consent.

---

## 4. Foundations

### 4.1 Colour: four whitish-blue directions to test

All four share the same structure: a **cool white canvas**, a **blue primary** for actions and links, **one warm accent** used rarely (To-Let red/coral for the brand tag and owner CTAs), and semantic freshness colours. Hex values were picked for AA contrast where noted; verify with a contrast checker after any change.

#### Option A: "Monsoon Sky" (brightest alternative)

Crisp, bright, most "trustworthy app" feeling.

| Role            | Hex                                                                              | Notes                                |
| --------------- | -------------------------------------------------------------------------------- | ------------------------------------ |
| Canvas          | `#F7FAFD`                                                                        | page background                      |
| Surface         | `#FFFFFF`                                                                        | cards, sheets                        |
| Tint            | `#EEF4FB`                                                                        | selected rows, chips, section washes |
| Border          | `#DCE6F2`                                                                        | hairlines                            |
| Ink (text)      | `#0E1B2E`                                                                        | headings and body                    |
| Muted text      | `#5A6B82`                                                                        | meta (≥ 4.5:1 on white)              |
| Primary 600     | `#1F5FD1`                                                                        | buttons, links (≈ 5.8:1 on white)    |
| Primary 700     | `#184BA6`                                                                        | hover/pressed                        |
| Primary 50      | `#EAF1FD`                                                                        | primary tint backgrounds             |
| Accent (To-Let) | `#E4572E` for icons/large text · `#C8431E` for buttons with white text (≈ 4.9:1) | use sparingly                        |
| Fresh           | dot `#12A26B` · text `#0B7A50`                                                   |                                      |
| Ageing          | `#D99A1E` · text `#8A5A00`                                                       |                                      |
| Stale           | `#C2410C`                                                                        |                                      |

Gradients:

- **Hero wash:** `linear-gradient(180deg, #F7FAFD 0%, #E6F0FB 100%)`
- **Sky mesh (hero background):** `radial-gradient(60% 50% at 15% 10%, #DCEBFF 0%, transparent 70%), radial-gradient(50% 40% at 85% 0%, #E9F3FF 0%, transparent 70%), #F7FAFD`
- **Brand gradient (illustrations, big CTA panel only):** `linear-gradient(135deg, #1F5FD1 0%, #3E8BEA 55%, #7CC0F5 100%)`

#### Option B: "Buriganga Dawn"

Blue with a warm dawn edge. Friendlier and more human, good for students.

| Role                    | Hex                                                                                        |
| ----------------------- | ------------------------------------------------------------------------------------------ |
| Canvas / Surface / Tint | `#FAFBFE` / `#FFFFFF` / `#EDF2FC`                                                          |
| Ink / Muted             | `#101828` / `#5B6578`                                                                      |
| Primary 600 / 700       | `#2453B3` (≈ 7:1) / `#1C418C`                                                              |
| Accent                  | `#F26B4F` (icons) · `#C94A30` (buttons)                                                    |
| Gradient: hero          | `linear-gradient(160deg, #EAF1FF 0%, #F6F4FF 45%, #FFF3EA 100%)` (blue to soft peach dawn) |
| Gradient: brand         | `linear-gradient(135deg, #2453B3 0%, #4F7FE0 60%, #F2A08B 130%)`                           |

#### Option C: "Glass Blue"

Cooler, fintech-crisp (Wise/Revolut-like calm). Best for the dashboards.

| Role                    | Hex                                                              |
| ----------------------- | ---------------------------------------------------------------- |
| Canvas / Surface / Tint | `#F5F8FC` / `#FFFFFF` / `#E8F0FA`                                |
| Ink / Muted             | `#0B1526` / `#56657A`                                            |
| Primary 600 / 700       | `#0B5FD8` / `#094AA8`                                            |
| Accent                  | `#FF6A3D` (icons) · `#C9471F` (buttons)                          |
| Gradient: hero          | `linear-gradient(180deg, #FFFFFF 0%, #EEF4FC 60%, #E2ECF9 100%)` |
| Gradient: brand         | `linear-gradient(120deg, #0B5FD8 0%, #2F86F6 50%, #8EC5FF 100%)` |

#### Option D: "River Teal-Blue"

Blue leaning toward water/teal. Calm and distinctive in the BD market, where most competitors are generic blue or green.

| Role                    | Hex                                                              |
| ----------------------- | ---------------------------------------------------------------- |
| Canvas / Surface / Tint | `#F6FAFB` / `#FFFFFF` / `#E7F2F5`                                |
| Ink / Muted             | `#0C1C24` / `#55707A`                                            |
| Primary 600 / 700       | `#0E6BA8` (≈ 5.7:1) / `#0B5586`                                  |
| Secondary               | `#0F8F8A` (teal, for map and commute)                            |
| Accent                  | `#E4572E` / `#C8431E`                                            |
| Gradient: hero          | `linear-gradient(180deg, #F6FAFB 0%, #E3F1F6 100%)`              |
| Gradient: brand         | `linear-gradient(135deg, #0E6BA8 0%, #1C9AB8 60%, #7FD3D9 100%)` |

#### Option E: "Midnight & Off-white" (founder favourite, current working default)

Taken from a founder-supplied reference (a product shot: off-white jacket, maroon tee, midnight-navy studio backdrop, silver pedestal). Colours were sampled from the image and then tuned for contrast. Premium and trustworthy, like a bank or a good tailor. Off-white surfaces keep the "whitish" feel, navy carries authority, and maroon is a rare, warm accent.

| Role            | Hex                                                           | Notes                                               |
| --------------- | ------------------------------------------------------------- | --------------------------------------------------- |
| Canvas          | `#FFFFFF`                                                     | white page on every screen (ADR 0007)               |
| Surface         | `#FFFFFF`                                                     | cards, sheets                                       |
| Off-white tint  | `#ECEDF1`                                                     | sections, selected rows (from the jacket)           |
| Border          | `#DADCE3`                                                     | hairlines                                           |
| Ink / Midnight  | `#0F1F34`                                                     | text, and dark "studio" sections (sampled backdrop) |
| Midnight deep   | `#081729`                                                     | gradient end, footer                                |
| Primary (navy)  | `#1A3358` (≈ 12.6:1 on white) · hover `#0F1F34`               | buttons, links, active nav                          |
| Steel blue      | `#A9B8CC` (text on navy, ≈ 8:1) · tint `#E6ECF4`              | secondary text on dark, info chips                  |
| Muted text      | `#5E6878` (≈ 5.5:1)                                           | meta                                                |
| Silver          | `#C9CDD6` / `#7C7E88`                                         | dividers on dark, icons, "pedestal" surfaces        |
| Accent (maroon) | `#6B1428` (≈ 10:1 on white) · deep `#480A1D` · tint `#F5E8EB` | To-Let tag, owner CTA, brand marks only             |
| Fresh           | dot `#12A26B` · text `#0B7A50`                                | freshness                                           |

Gradients:

- **Midnight studio** (dark landing sections, hero option): `radial-gradient(80% 70% at 70% 15%, #1E3354 0%, #0F1F34 55%, #081729 100%)`
- **Off-white wash** (light sections): `linear-gradient(180deg, #FFFFFF 0%, #ECEDF1 100%)`
- **Silver pedestal** (stage under a featured object, e.g. the QR To-Let board): `linear-gradient(180deg, #D5D8DF 0%, #9EA3AE 100%)`

How to use it:

- **App surfaces stay light:** white page, white cards with a hairline border, tinted groups, navy text and buttons. Maroon appears only on the To-Let tag, owner actions and brand marks (≤ 1–2 places per screen).
- **The landing page alternates** midnight "studio" sections with off-white sections. The reference's art direction transfers well: the **QR To-Let board shot like a product** on a silver pedestal against midnight navy, with soft top light.
- Test risk: navy + maroon can feel formal or "corporate" to 20-year-old students. The preference test must include students, not only the team.

**Gradient rules (all options):**

1. Gradients are **backgrounds and illustration fills only**. Never on body text and never on small buttons.
2. Stay within one hue family (blue → sky, blue → teal). The only warm transition allowed is Option B's dawn wash at very low saturation.
3. At most **one gradient surface per screen** (usually the hero or one CTA panel).
4. App surfaces (search results, listing, chat, dashboards) are **flat**: canvas + white surfaces + tint.
5. Dark mode comes later, with its own tuned ramp; don't invert.

**How we choose:** put **E** (current favourite) and the strongest one or two of A–D on the same 3 screens (home hero, listing card list, lister dashboard) in Figma, show them to 5–8 target users plus 2 owners, ask which feels most trustworthy and most "for me", then lock one.

### 4.2 Typography

| Role                                    | Candidate (to test)                                                       | Why                                           |
| --------------------------------------- | ------------------------------------------------------------------------- | --------------------------------------------- |
| Bangla display (hero, wordmark lockups) | **Anek Bangla** (variable width) or **Tiro Bangla** (editorial)           | Characterful, still very readable             |
| Bangla UI/body                          | **Noto Sans Bengali** or **Hind Siliguri**                                | Robust conjunct rendering on low-end Android  |
| Latin UI/body                           | **Instrument Sans**, **Geist** or **General Sans** (not Inter by default) | Avoids the generic look while staying neutral |
| Numbers                                 | Tabular figures for prices/tables                                         | Prices align in lists                         |

Rules: Bangla line-height 1.6–1.75, Latin 1.45–1.55. Weights 400/500 (600 rarely). Type scale (mobile → desktop): 13/15/17/20/24/32/44 → 14/16/18/22/28/40/60. Max line length ~70 characters. Bangla numerals in `bn` locale with lakh grouping (৳১,২০,০০০). Self-host and subset the fonts. Test every face with conjunct-heavy words (ক্ষ, ন্ত্র, স্থ, জ্ঞ).

### 4.3 Shape and spacing

| Token         | Value   | Used for                                          |
| ------------- | ------- | ------------------------------------------------- |
| `radius-xs`   | 6 px    | inputs, small tags, table chips                   |
| `radius-sm`   | 10 px   | buttons, dropdowns                                |
| `radius-md`   | 14 px   | listing cards, image thumbnails                   |
| `radius-lg`   | 20 px   | bottom sheets, modals, gallery                    |
| `radius-xl`   | 28 px   | hero panels, big CTA panel, QR board preview      |
| `radius-full` | 9999 px | search pill, filter chips, avatars, freshness dot |

- **Nested radius:** inner = outer − padding (minimum 4 px). Photos inside a 14 px card with 8 px padding get 6 px.
- **Spacing:** 4 px base grid: 4, 8, 12, 16, 20, 24, 32, 40, 56, 72, 96. Spacing inside a group is smaller than spacing between groups.
- **Elevation, three levels:**
  - **0 resting:** hairline border, no shadow. Used for cards in lists and table rows.
  - **1 floating:** `0 12px 32px -16px rgb(15 31 52 / 0.22)`. Used for things that sit _over_ something: the search card over the hero, a map popup card, the sticky contact bar, sheets, UI cards over photos.
  - **2 lifted:** `0 24px 60px -24px rgb(15 31 52 / 0.30)`. Used for the landing showcase object only, such as the QR board or the tilted product UI.
  - Shadows are navy-tinted, never pure black and never coloured.
- **Mixing shapes on purpose:** a listing card (14 px) holds a circular avatar, pill chips and the To-Let tag. The variety comes from meaning, not decoration.

### 4.4 Iconography

Lucide, 1.5 stroke, 20 px in UI (16 px in dense tables). The custom Dhaka set is drawn on the same grid (see RESOURCES.md §3). Icons take the colour of their text role. No icon tiles above every heading.

### 4.5 Motion

- **Library:** Motion (app), Rive (hero story and illustrations).
- **Durations:** 120 ms (hover/press), 200 ms (small transitions), 320 ms (sheets, page elements). One easing curve: `cubic-bezier(0.2, 0.8, 0.2, 1)`.
- **Animate only** `opacity` and `transform`. Never `transition: all`, never width/height/top/left.
- **One page-load moment** per page. No fade-up on every section, no parallax on text, no scroll-jacking.
- **Allowed loops:** the freshness pulse (≤ 3 cycles) and skeleton shimmer. Nothing else loops.
- `prefers-reduced-motion` and Save-Data turn off all non-essential motion and video.

#### 4.5.1 Landing page exception: "cinematic, but steady" (approved by the founder, 11 Dec 2026)

Applies **only to marketing landing pages** (home, area pages, owner page). App screens (search, results, listing, chat, dashboards, admin) keep §4.5 exactly.

The page moves; the components do not wobble. Motion belongs to the _chapters_ (video, 3D model, window zoom, card deal, gallery columns) and to text arriving once. Everything a person reads or presses stays still and solid.

| Topic           | Landing rule                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| --------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Steady parts    | Nav, search, buttons, chips, form fields, cards at rest, FAQ and footer never tilt, bounce, skew, shake or follow the cursor. No magnetic buttons, no elastic/back/spring overshoot.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| Durations       | UI feedback keeps 120 / 200 / 320 ms. One-time reveals 600–1000 ms. Page-load intro ≤ 2.4 s in total. Scroll chapters follow the scroll (scrubbed).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| Easing          | House curve for UI; `cubic-bezier(0.16, 1, 0.3, 1)` for reveals. Nothing that overshoots.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| Text            | Headings reveal once, by line or word mask (Bangla by word or grapheme, never by character). Body text: opacity plus a rise of ≤ 16 px. No blur on text, no parallax on text.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| Properties      | `opacity` and `transform`; `clip-path` only for image, video and frame reveals. No filter animation on text.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| Cards           | Hover: 2 px lift, shadow and sheen change, photo inside may ease to scale 1.03. No 3D tilt.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| Scroll          | Native scroll speed. Smooth scrolling may soften the wheel but never changes distance. At most 3 pinned chapters per page, each ≤ 2.6 screen heights.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| Loops           | The muted hero video (pauses off-screen, poster image under reduced motion) and the freshness pulse. Nothing else loops.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| 3D / WebGL      | One model per page, loaded after first paint, paused off-screen, photo fallback for reduced motion, Save-Data and no WebGL.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| 3D choreography | The model tells the story in beats tied to the text: floors stack in, it turns, free windows glow, the camera flies into one flat and its wall swings open, then it pulls back and the floors split with that flat sliding out beside its move-in cost. Each beat lands while its text crosses mid-screen. The model never stands alone: it sits on a Dhaka corner plot (road with a moving rickshaw and CNG, side lane, boundary wall and gate, trees, painted neighbour blocks behind and to the left). Neighbours are softer than the subject and the camera sides stay open. Distance thins the street out to nothing, so it melts into a sky the page draws behind the canvas. That sky starts from the page colour, so the chapter has no hard top edge. The light goes from afternoon to dusk while the free flats light up. |
| 3D interaction  | A bonus, never the only way: scrolling alone tells the whole story. A sideways drag turns the street with some weight, a mouse leans the view slightly, a lit window can be pressed to go to its room, the desk lamp switches, and floors slide out in the last beat. Vertical swipes always scroll the page. The view returns to the story as the reader scrolls on. One small hint says so until the first drag.                                                                                                                                                                                                                                                                                                                                                                                                                  |
| 3D realism      | Architectural-render realism, not photo-real: CC0 photo-scanned textures and a sky HDRI from Poly Haven (hotlinked, 1k; normals and HDRI desktop only), real wall openings with sliding frames and square security grills, rounded edges that catch the light, brick, laundry, water tanks, solar panels and overhead wires, trees shaded as one mass, one film curve for phone and desktop, and ground-truth AO on desktop. Edges are multisampled in the picture buffer too. The sun is fixed to the plot, so shadows are redrawn only when something moved. Weak GPUs first lose resolution, then AO. Scans are lifted to the page's light tone, never left dark. Never textures from Pinterest or other unlicensed images.                                                                                                      |
| Map             | One interactive map per page (MapLibre + OpenStreetMap tiles, attribution kept). It loads near the viewport and makes one camera flight from city to area when it comes into view; then it only moves when the reader picks an area or campus. Pins drop in once (stem, base, card; no overshoot). Zoom needs Ctrl + scroll or two fingers, so the page never gets stuck in the map. Area zones and shifted sample dots only, never a home's exact position.                                                                                                                                                                                                                                                                                                                                                                        |
| Performance     | Smoothness is part of the design. Targets on a mid-range Android phone: LCP ≤ 2.5 s, CLS ≤ 0.05, INP ≤ 200 ms, scrolling at 60 fps with no long task over 50 ms while scrolling. Heavy parts (WebGL, map, video) load after first paint and pause off-screen; device pixel ratio capped (2 desktop, 1.5 phone); every image has width and height.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| Page tint       | Pale section tints, cross-faded by opacity in 320 ms.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| Cursor          | A cursor label is allowed over media only.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| Hero            | Image-led hero may be a full-bleed muted video inside a thin white frame, with the search inside the frame and fully visible on the first screen at 390, 768, 1024 and 1440.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| Type            | Instrument Serif is approved for the one serif-italic phrase per landing section (English pages).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |

Reduced motion and Save-Data: everything visible at rest, no autoplay video, no WebGL, no pinning.

### 4.6 Depth, layering and imagery (v0.2)

The craft moves that separate a designed page from an AI layout (from INSPIRATION_NOTES §5.1). Use them on purpose and sparingly.

| Device                | Where we use it                                                                                                                                                             | Rules                                                                                                            |
| --------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| **Straddle**          | Search card across the hero's bottom edge. Listing cards over a navy band that starts halfway down them. "True cost" card across a section boundary.                        | Elevation 1. Max one straddle per viewport. On mobile, the search card straddles; the cards don't.               |
| **Bleed**             | Hero building cut-out leaves the frame at the right or bottom. Collage photos run off the edge.                                                                             | Never bleed text or a control. Keep the subject's important part inside the safe area at 390.                    |
| **Fade mask**         | A building's base dissolves into the page (`mask-image: linear-gradient(to bottom, #000 70%, transparent)`). The sky gradient behind it is part of the scene.               | Fades come from the photo's own sky. One fade per section.                                                       |
| **Float on photo**    | Our real UI (listing card, freshness tag, evidence chip) floats beside a real person or room photo.                                                                         | Real components rendered in code, never a screenshot. Elevation 1 and a white surface.                           |
| **Annotated photo**   | Leader lines from a room photo to callouts: "গ্যাস লাইন" (gas line), "IPS আছে" (IPS available), "লিফট" (lift), "পানি ২৪ ঘণ্টা" (water 24 h).                                  | Hairline 1 px in navy/silver, a 6 px dot at the anchor, Bangla label. Real attributes of that real listing only. |
| **Highlight word**    | One headline word set inside a **To-Let tag** shape (maroon or navy pill), e.g. "যে বাসা **[খালি]**, শুধু সেটাই দেখুন" ("See only the places that are actually **[vacant]**"). | Max one per page section. Bangla-safe padding (the tag must clear the top matra and descenders).                 |
| **Bento**             | Lister dashboard, landing "how we check" chapter.                                                                                                                           | Cells of 2–3 different sizes. The largest cell holds the most important number.                                  |
| **Big light numbers** | KPIs and true cost.                                                                                                                                                         | 40–60 px, weight 300–400, tabular, Bangla digits in `bn`.                                                        |
| **Hatched segment**   | Progress bars: confirmed (navy) · ageing (amber) · **needs reconfirm (hatched)**.                                                                                           | Hatch = 45° stripes in the border colour; never colour alone.                                                    |

**Photography direction (commission a shoot; it is the brand):**

- **Hero object:** one real Dhaka residential building (balconies, grills, water tank, a To-Let sign on the gate) shot at a low angle in morning light, cut out cleanly, set on the Option E/A sky. Also shoot a dusk version for the navy "studio" sections.
- **People:** 3–4 real students or young workers (consented, paid) on a rooftop, at a mess table, carrying a bag up stairs.
- **Rooms:** real mess rooms and seats, tidy but not staged into luxury.
- **Drawing layer:** a pencil/line-art version of the same building (hand-drawn or traced from the photo by an illustrator) for the drawing-to-reality reveal.
- Never luxury villas.

**Where AI-generated images are allowed** (prompts in [IMAGE_PROMPTS.md](IMAGE_PROMPTS.md)):

| Use                                                                                                | AI image OK?                                                                                            |
| -------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| Moodboard, Figma exploration, hi-fi prototype                                                      | Yes, all of it                                                                                          |
| Brand art at launch: hero building (day, sketch, dusk), sky plate, QR board product shot, textures | Yes. It is a generic illustration, not a listing, and never captioned as a real place or a real listing |
| Annotated room photo (gas, IPS, water callouts)                                                    | Prototype only. At launch it is a real photo of a real listing, because the callouts state facts        |
| People (students, owners, team)                                                                    | Prototype only. At launch, real paid, consenting people                                                 |
| Listing photos                                                                                     | **Never**                                                                                               |

---

## 5. Mobile and web: both are first-class

Breakpoints: **390** (design base) · **768** · **1024** · **1440**. Every screen is designed at 390 and 1440 in Figma, and 768 is checked.

| Area             | Mobile (390)                                                                                                                                                   | Web (1024+)                                                                                                                                                                                                                                                                                                                                 |
| ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Navigation       | Bottom tab bar: হোম/সার্চ (Home/Search) · সেভড (Saved) · মেসেজ (Messages) · প্রোফাইল (Profile). The lister gets its own tab set when switched to the owner role. | Top bar: logo · search pill (collapses on scroll) · "List your place" · language · avatar                                                                                                                                                                                                                                                   |
| Search           | Full-screen search sheet; filters in a **bottom sheet** with sticky "Show 23 results"                                                                          | Search pill with segments (area · type · budget · move-in); filters in a left panel or popovers                                                                                                                                                                                                                                             |
| Results          | Single-column cards; a map toggle as a floating pill                                                                                                           | **List + map split** (list 60% / map 40%), hover card ↔ map pin linkage. Selected pin opens a floating card on the map; "ম্যাপ সরালে খুঁজুন" ("Search as I move the map") toggle. Active filter chips are outlined in navy, inactive ones filled tint.                                                                                          |
| Listing detail   | Full-bleed gallery → content → **sticky bottom contact bar** (Message · Call · WhatsApp)                                                                       | Two columns: content left, **sticky contact + true-cost card right**                                                                                                                                                                                                                                                                        |
| Chat             | Full-screen thread, input pinned above keyboard                                                                                                                | Inbox list + thread (two-pane)                                                                                                                                                                                                                                                                                                              |
| Lister dashboard | Big-number header ("৩টি সিট খালি" / "3 seats vacant"), then stacked unit rows with one-tap Confirm / Rented                                                    | **Top pill nav** (আজ / ইউনিট / মেসেজ / QR বোর্ড, i.e. Today / Units / Messages / QR board; solid navy active pill, circular icon buttons). Under it a **bento**: big light KPIs, freshness bar with a hatched "needs reconfirm" segment, unit table with photo thumbnails and status pills, and a reply-rate tile. Detail opens in a drawer. |
| Admin console    | Not supported on phones (tablet minimum)                                                                                                                       | Queue list + split review view, keyboard shortcuts                                                                                                                                                                                                                                                                                          |
| Landing          | Story compressed to 4 chapters; video replaced by poster/Rive                                                                                                  | Full scroll story (§7)                                                                                                                                                                                                                                                                                                                      |

Touch targets ≥ 44 px. Thumb-zone placement for primary actions on mobile. PWA install prompt only after a meaningful action (a save or a message sent), never on first load.

---

## 6. Inspiration plan per screen

For each screen: collect 5–10 references into the Figma "01 Moodboard" page, write one line per reference on _what_ we borrow, then sketch. Dribbble and Pinterest give mood; **Mobbin gives real shipped flows**, so always validate a Dribbble idea against a real app.

| Screen                   | Dribbble / Pinterest search terms                                                                    | Mobbin / live products to study                   |
| ------------------------ | ---------------------------------------------------------------------------------------------------- | ------------------------------------------------- |
| Landing hero             | "real estate landing page", "rental app hero", "property search hero", "scroll storytelling website" | Airbnb home, SpareRoom, Awwwards "real estate"    |
| Login / OTP / onboarding | "phone OTP login mobile", "onboarding role selection", "minimal sign in screen"                      | bKash, Wise, Revolut, Airbnb sign-up              |
| Search + filters         | "filter bottom sheet", "search with chips mobile", "property filter UI"                              | Airbnb, Zillow, Rightmove, Booking                |
| Results (list/map)       | "map list split view real estate", "property listing card"                                           | Zillow, Airbnb map, Idealista                     |
| Listing detail           | "property detail page mobile", "apartment details UI", "price breakdown UI"                          | Airbnb room page, Rightmove, Wise (fee breakdown) |
| Evidence / verification  | "verification status UI", "trust badge timeline", "checklist status"                                 | Airbnb identity, Stripe verification, Revolut KYC |
| Chat                     | "chat app UI mobile clean", "inbox two pane"                                                         | WhatsApp, Airbnb messages, Intercom               |
| Lister wizard            | "multi step form mobile", "listing creation flow", "upload photos UI"                                | Airbnb host onboarding, Etsy listing              |
| Lister dashboard         | "property management dashboard", "landlord dashboard", "SaaS dashboard light blue"                   | Airbnb host Today, Stripe dashboard, Linear       |
| Admin review             | "moderation queue UI", "document review split view", "kanban review"                                 | Linear, Stripe Radar review, Zendesk              |
| Empty / error states     | "empty state illustration minimal", "offline state mobile"                                           | Duolingo, Notion                                  |
| Bangla typography        | "Bangla typography poster", "বাংলা টাইপোগ্রাফি", "Bengali lettering"                                  | Local brand work (Pinterest, Behance)             |
| Colour / gradient        | "light blue gradient UI", "white and blue UI", "soft sky gradient background"                        | backgrounds.supply (licensed)                     |

---

## 7. Landing page concept (scroll story)

Search stays usable at the top. The story unfolds below it. Each chapter is one screen tall (desktop) and has **one** moment.

1. **Hero (light sky).** Left: big Bangla headline with one word in the To-Let tag highlight ("যে বাসা **[খালি]**, শুধু সেটাই দেখুন।" / "See only the places that are actually **[vacant]**."), one sentence, and a text link with an arrow. Right: the **real Dhaka building cut-out** rising from the bottom, bleeding off the right edge, its base fading into the page. A small floating freshness tag sits on its gate ("৬ ঘণ্টা আগে কনফার্ম" / "Confirmed 6 h ago"). The **search card straddles the hero's bottom edge** (segment tabs সিট / রুম / মেস / ফ্ল্যাট, i.e. Seat / Room / Mess / Flat; area · budget · move-in). Mobile: the building sits behind the headline, cropped; the search card straddles below it.
2. **From poster to proof (drawing-to-reality).** Scroll-linked mask wipe: the building as a pencil drawing with a hand-painted To-Let sign turns into the real photo, and evidence chips appear one by one. The problem line runs beside it: three calls, "ভাড়া হয়ে গেছে" ("Already rented"), "নম্বর বন্ধ" ("Number switched off"), a wasted rickshaw trip.
3. **Inside the room (annotated photo).** A real mess-room photo with leader-line callouts: gas line or cylinder, IPS, water, lift, female-only. Tap a callout to see the evidence and its date. Real UI components.
4. **True cost (bento).** A live mini-calculator in the large cell: rent + service + gas + utilities, then the advance → "ঢোকার সময় মোট লাগবে ৳১৮,৬০০" ("Total needed to move in: ৳18,600"), in big light numbers. Small cells: commute time and the freshness timeline.
5. **For owners (midnight studio).** Navy studio section. The **QR To-Let board shot like a product** on a silver pedestal (elevation 2), with the SMS one-tap confirm floating beside it ("এখনো খালি? হ্যাঁ / ভাড়া হয়ে গেছে" / "Still vacant? Yes / Rented"). The lister dashboard is shown once, tilted in perspective.
6. **Where we are.** An honest map: live in Rampura, next areas marked "coming soon".
7. **People.** A real student on a rooftop with our listing card floating beside them, real team faces, WhatsApp support, FAQ.

Rhythm: light sky (1) → off-white (2–4) → midnight navy (5) → off-white (6–7). Listing cards in a "fresh today" strip sit across the boundary into the navy band.

Performance: hero LCP is the headline text, not the animation. Rive loads after LCP. Total hero media ≤ 1.5 MB on mobile.

---

## 8. Design process and Figma setup

**Figma file pages:** `00 Cover` · `01 Moodboard` · `02 Brand` · `03 Foundations` (variables: colour options A–D as modes, type, radius, spacing) · `04 Components` · `05 Flows (low-fi)` · `06 App — Mobile` · `07 App — Web` · `08 Landing` · `09 Admin` · `99 Archive`.

**Phases:**

| Phase                                              | Output                                                                              | Review gate                                                                               |
| -------------------------------------------------- | ----------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| D1 Moodboard (1 wk)                                | References per screen (§6), 2–3 visual directions                                   | Team picks 2 to test                                                                      |
| D2 Brand (1–2 wk)                                  | Wordmark brief to a letterer, colour test of A–D, type test, To-Let tag, icon brief | 5–8 user preference test → lock                                                           |
| D3 Foundations + components (1–2 wk)               | Figma variables + `packages/ui` tokens in sync; core components with all states     | Design critique + a11y check                                                              |
| D4 Low-fi flows (1 wk)                             | 6 core tasks at 390 and 1440                                                        | 5 users per role usability test                                                           |
| D5 Hi-fi app (2–3 wk, ahead of dev by 1–2 sprints) | Mobile + web screens                                                                | Critique, then dev handoff                                                                |
| D6 Landing + motion (1–2 wk)                       | Story, Rive files, photo shoot                                                      | Performance budget check                                                                  |
| D7 Build loop (ongoing)                            | Implemented screens                                                                 | Playwright screenshots at 4 widths + Impeccable detect + our checklist + Lighthouse + axe |

**Handoff:** Figma Dev Mode, tokens exported to the Tailwind preset in `packages/ui`, each component with states (default, hover, focus, pressed, disabled, loading, error, empty, offline) in both languages. Test long Bangla strings: Bangla is often 20–40% longer than English.
