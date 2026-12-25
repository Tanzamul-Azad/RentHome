---
name: rent-a-home-design
description: Project design and frontend rules for the Rent-a-Home Bangladesh rental marketplace. Use for ANY UI work in this repo (designing or building pages, components, landing page, dashboards, admin console, emails, empty states, copy), for reviewing or auditing UI, and before choosing colours, fonts, icons, animations or third-party components. Enforces the brand, Bangla-first typography, trust rules and anti-"AI-look" standards.
---

# Rent-a-Home design skill

This skill is the house standard. Where it conflicts with a general design skill, **this skill wins**. Source documents (read the relevant one before starting):

- `docs/design/DESIGN_DIRECTION.md`: brand, colour options, type, shape, motion, mobile/web patterns, landing story
- `docs/design/INSPIRATION_NOTES.md`: competitor and reference teardown, patterns to adopt and avoid
- `docs/design/RESOURCES.md`: approved libraries, icons, licences
- `docs/MASTER_PLAN.md` §14–15: UX plan, IA and frontend architecture

## 0. Before you design or build anything

1. **Name the screen's job** in one sentence and the user (student / job holder / family / owner / staff reviewer).
2. **Check for an approved Figma frame.** If one exists, implement it faithfully. Don't invent layout. If none exists, say so and propose a low-fi layout (ASCII wireframe) for approval first.
2b. **Gather references per section.**
   - Look at strong work for each section of the screen: Dribbble, Pinterest, Mobbin, and the benchmark sites in INSPIRATION_NOTES.
   - Name the pattern each reference uses and why it fits our users.
   - Then design our own version with our tokens.
   - These sites are for ideas only: never copy a layout one-to-one, and never ship their images, icons or copy.
   - Record references and the chosen pattern in `docs/design/pages/<page>.md`.
3. **Write a 5-line plan:** layout concept, where the *one* bold moment is, which tokens (colour option, type roles, radius tokens), which components (from `packages/ui` first), and what data states exist (loading, empty, error, offline, unknown values).
4. Re-read §2 (trust rules) if the screen shows a listing, price, verification or contact.

## 1. Brand essentials

- Promise: **"what you see is real and current."** Premium craft applied to everyday Dhaka: architecture-studio layering, atmosphere and type, but the subject is ordinary buildings, rooftops, mess rooms and real students. Never luxury imagery. Landing pages are cinematic; app screens are calm and fast, with depth.
- The page is white on every screen, as on the landing; the palette is locked (ADR 0007): navy `#1A3358` primary, midnight `#0F1F34` ink and studio panels, maroon `#6B1428` as the one accent. Hierarchy comes from grouping: each kind of information sits on its own ground (a tint, a midnight panel or a bordered white card), never as plain text on one ground.
- Signatures: the **To-Let tag** (freshness/status), the **freshness pulse** (only for < 24 h confirmations, ≤ 3 cycles), **big Bangla type**, **custom Dhaka icons**, real Dhaka photography.
- English is the default language (ADR 0006); Bangla is a full second language, one tap away. Every string has `bn` and `en` versions, and Bangla typography rules still apply. Never hard-code UI text.

## 2. Trust rules (product-critical)

- **Price is never "Negotiable" or "Call for price".** Show the **true monthly total** with its basis (per seat / room / flat). Unknown parts are labelled "unknown", never silently omitted.
- **Never a bare "Verified" badge.** Use evidence chips that name the check and its date ("মালিকের অনুমতি · ৭ ডিসে" / "Owner permission · 7 Dec").
- **Freshness is always visible** on cards and detail pages ("৬ ঘণ্টা আগে কনফার্ম" / "Confirmed 6 h ago").
- **Never invent** metrics, user counts, testimonials, ratings, press or partner logos. Before real data exists, explain the method instead.
- **Listing images are real.** Never AI-generated or AI-altered listing photos. AI art only for clearly non-listing brand illustration.
- **Privacy:** public UI never shows exact address, house number, precise map pin, phone (until an explicit reveal), NID or document images. Maps show an approximate area circle.
- Sponsored items are labelled "স্পন্সরড" ("Sponsored") and look different from trust signals.

## 2b. Every page is engaging, never dull (founder rule, 11 Dec 2026)

The founder's standard: **no page is plain, mostly white or empty.** "Full white is not my website." Calm is not the same as bare. This applies to every page, not only the landing.

- **Gather references first, per page.** Before designing or restyling a page, collect 4–6 references for that page type from Dribbble, Pinterest, Mobbin and benchmark sites, focusing on layout patterns and colour themes. Note them in the page's design note in `docs/design/pages/`. Borrow patterns, never copy a design, its art or its copy.
- **Ground:**
  - The page is white (ADR 0007); cards are white with a hairline border, and colour comes from section grounds and panels.
  - Each section gets a ground of its own: a tint (`tint-sky`, `tint-mist`, `tint-mint`; never cream or beige), a midnight studio band, or a real photo.
  - Alternate them so neighbouring sections differ.
- **Every section has a visual device**, not only text, chosen from:
  - a real photo (atmosphere only on non-listing pages);
  - a person in a Dhaka scene (`components/person-hero.tsx`), taken as **one picture**: person and place share the same light. Never paste a cut-out person on a photo or a flat colour; the one exception is the landing's closing advert, the founder's approved storyboard (25 Dec 2026), where big words stand between the man and a street printed in the same navy ink. No label about how it was made (founder, 26 Dec 2026), never one near a listing, and never captioned as a real named place;
  - a product component shown working (evidence chips, cost receipt, SMS check, area circle);
  - a numbered bento of tinted cards;
  - an annotated photo.
- **Heroes:**
  - Content pages (about, safety, help, list intro, sign-in, 404) open with a hero panel: a tinted or midnight ground, the title in plain type (no accent word, no highlight box), a lead, and a photo or a working component. Vary the art from page to page.
  - App pages (search, listing, list steps) keep a compact header but still sit on the tinted canvas with colour in their components.
- **Motion:**
  - Content pages may reveal sections as they scroll into view, using CSS `animation-timeline: view()` on opacity and transform, as a progressive enhancement that is off under reduced motion.
  - Every page keeps one designed moment.
- **Colour combination:** midnight (#0F1F34) and navy for weight, the four tints for rhythm, maroon (#6B1428) for the one accent, sun yellow (`sun`, `sun-soft`) for warm notes and numbers, and freshness green only for freshness. No light pink or blush anywhere (founder, 26 Dec 2026), no purple, neon or gradient text.
- **Blended washes (founder preference):**
  - Grounds on content pages are soft blends of two neighbouring palette colours across the whole surface, for example sky→mint, sky→white, or midnight→midnight-2.
  - Use linear blends at about 135° (midnight about 160°), with Tailwind `bg-linear-135 from-… to-…`.
  - Never a one-sided glow, radial light blob, spotlight or neon edge, which read as generic AI.
  - This overrides the "one gradient per screen" limit in §3 for content pages and bands only. App surfaces (forms, dashboards) stay flat; listing cards and the message panel are blended, at the founder's wish (26 Dec 2026).
- **Brand moments are adverts, not listing cards** (the landing's hunt chapter): one idea per poster, a big word behind the person, two inks, real things from the street (a To-Let paper, a "Rented" stamp, group replies). Graphic design leads, because a plain realistic picture alone reads as AI-made.
- **Still true:** trust rules (§2) win over decoration; no invented metrics, testimonials or logos; listing photos are real; app surfaces carry no decorative gradients (a photo scrim is fine).

## 3. Anti-"AI-look" rules

**Layout and shape**
- Group with whitespace, alignment and hairlines first; use a card only for one tappable object. **No card inside a card.** Max two levels of containers.
- Use the radius tokens by meaning: `xs 6` inputs/tags · `sm 10` buttons · `md 14` cards · `lg 20` sheets/modals · `xl 28` hero/CTA panels · `full` search pill, chips, avatars, dot. Nested radius = outer − padding (min 4).
- Vary sizes and rhythm: bento grids and collages with 2–3 cell sizes, not uniform grids of identical boxes.
- **Use the depth devices in DESIGN_DIRECTION §4.6** on purpose: straddle (search card across the hero edge, cards over a colour band), bleed (cut-out building off the edge), fade mask (photo base into the page), float (real UI on real photos), annotated photo (leader lines), hatched bar segment. At most one straddle per viewport.
- Hero: **image-led** (real Dhaka building cut-out on a sky fade) with the headline left and the search card straddling the bottom edge. No centred-template hero with an eyebrow + 3 feature cards, no gradient blobs.
- Elevation has three levels: 0 resting (hairline), 1 floating (things over other things), 2 lifted (landing showcase only). Shadows are navy-tinted and diffuse.
- Dribbble-style outer "presentation frames" around the whole UI are not product. Don't ship them.
- Equal left and right content edges; container capped (≈ 1200–1280 px), gutters grow on wide screens, the text measure doesn't.

**Colour**
- Tokens only (CSS variables from `packages/ui`). No literal hex in components.
- One gradient surface per screen at most, same hue family (blue → sky / teal). Never purple→blue, never gradient text, no neon glows or coloured shadows.
- App surfaces (results, listing, chat, dashboards, admin) have **no gradients**; depth there comes from elevation and layering, not colour.
- Gradients come from the scene (sky → white fade, dusk haze, midnight studio light), never decorative blobs.
- Text contrast ≥ 4.5:1 (≥ 3:1 for large text and icons). The freshness green dot is decorative; its text uses the darker text token.

**Type**
- Approved faces only (DESIGN_DIRECTION §4.2). Weights 400/500, 600 rarely; no 700–900 display weights by default.
- Sentence case. **No tracked ALL-CAPS eyebrows**, no small-caps labels, no middle-dot meta strings as decoration.
- Headlines are plain: no serif-italic accent words and no highlight boxes (founder decision, 14 Dec 2026; they read as AI-generic when repeated). The serif appears only in the wordmark and the hero motto line.
- KPI and price numbers: large and light (40–60 px, weight 300–400), tabular.
- Bangla line-height 1.6–1.75; Latin 1.45–1.55; measure ≤ ~70 characters. Tabular figures for prices.
- Bangla numerals and lakh grouping in `bn` (৳১,২০,০০০); lakh grouping in `en` too (BDT 1,20,000).

**Icons**
- Everything about a home (type, features, rules, journeys) uses our own drawings, `HomeIcon` in `components/home-icons.tsx`; Lucide (1.5 stroke, 20 px UI / 16 px dense) for the rest. One set per context. Icons inherit text colour.
- **No emoji as icons.** No rounded-square icon tile above every heading.

**Copy**
- Plain, specific, active. CTAs are verb + object ("মালিককে মেসেজ করুন" / "Message the owner", "এখনো খালি" / "Still vacant"). Max two actions in a hero.
- No hype words (seamless, revolutionary, unlock, supercharge, magic), no exclamation marks, no "Welcome back!" headlines, no unverifiable claims.
- Errors say what happened and how to fix it, in plain Bangla; no apologies, no blame.

**Motion**
- Motion library in app; Rive for the hero story and illustrations.
- Animate only `opacity` and `transform`. Never `transition: all`, never width/height/top/left.
- Durations 120 / 200 / 320 ms; one easing `cubic-bezier(0.2, 0.8, 0.2, 1)`.
- App: **one** moment per screen. Landing: one *different* designed moment per chapter (drawing-to-photo wipe, annotated photo, live calculator). No fade-in on every section, no parallax on text, no scroll-jacking, no hover-scale on cards (a 1–2 px lift or border change is enough).
- Only allowed loops: freshness pulse (≤ 3 cycles) and skeleton shimmer.
- `prefers-reduced-motion` and Save-Data: everything visible at rest, no autoplay video, no WebGL.
- **Landing pages only:** the "cinematic, but steady" exception in DESIGN_DIRECTION §4.5.1 replaces the durations, reveal, loop and hero rules above. Chapters move; components (nav, search, buttons, cards, chips, footer) never wobble, tilt or follow the cursor.

## 4. Mobile and web

- Design and verify at **390, 768, 1024, 1440**. Mobile is not a squeezed desktop and desktop is not a stretched phone. Follow the pattern table in DESIGN_DIRECTION §5 (bottom tabs, filter bottom sheet, sticky contact bar on mobile; search pill, list+map split, sticky contact card, sidebar dashboards on web).
- Touch targets ≥ 44 px; primary actions in the thumb zone; full-width buttons on 390 where it helps.
- No horizontal scroll at any width (`overflow-x: clip` on html/body; image grid tracks `minmax(0, 1fr)`).
- Performance budgets: LCP ≤ 2.5 s on mid-range Android/4G, initial JS ≤ 170 KB gz on public pages, CLS ≤ 0.1. Images: AVIF/WebP, explicit sizes, blur placeholders, lazy below the fold.

## 5. Components and third-party code

- Order of preference: existing `packages/ui` component → shadcn/ui base → (landing page only) React Bits / Magic UI / Aceternity effect via the shadcn registry. Every import becomes reviewed source in `packages/ui` and is listed in `THIRD_PARTY_NOTICES.md` with its licence.
- **Effects (WebGL, canvas, particle and shader backgrounds) are for the landing page only**, loaded after LCP, paused off-screen, disabled for reduced motion and Save-Data.
- **Bangla text effects:** never split Bangla by character. Split by grapheme cluster (`Intl.Segmenter('bn', { granularity: 'grapheme' })`) or by word, and test with conjunct-heavy words (ক্ষ, ন্ত্র, স্থ, জ্ঞ).
- Never copy another site's code, copy, photos or signature effect. Never adopt another brand's whole design system (e.g. a DESIGN.md of a real company).

## 6. Every component and screen must have

- States: default, hover, focus-visible (instant, clearly visible), pressed, disabled, loading (skeleton), empty, error, offline, and "unknown value" where data can be missing.
- Both languages checked, including Bangla strings 20–40% longer than English.
- Keyboard path and screen-reader labels in both languages; colour never the only signal.
- Analytics events per `docs` event dictionary (no PII).

## 7. Review loop before calling UI done

1. Screenshot the page at 390 / 768 / 1024 / 1440 (Playwright) and look at every one.
2. Run the checklist in `references/review-checklist.md` and fix every failure.
3. If installed, run `npx impeccable detect <path-or-url>` and resolve findings, or record a waiver with a reason.
4. Run axe (accessibility) and Lighthouse (performance budgets).
5. Compare against the Figma frame; list any deviation and why.

Report what was checked and what was waived. Never claim "pixel-perfect" or "accessible" without having run the checks.

## Credits

The anti-"AI-look" rules here are our own wording, informed by Anthropic's `frontend-design` skill, Impeccable (pbakaus), Hallmark (Nutlope), Taste Skill (Leonxlnx) and **Unslop by Damir Sokolovsky** (heydamir/unslop, CC BY 4.0).
