---
name: premium-landing-craft
description: The working method for designing and building premium, cinematic, non-generic landing pages and marketing scroll stories. It covers gathering ideas from references (sites, reels, galleries) and turning them into our own techniques, mapping sections to the questions visitors ask, building 2–3 competing directions, vetting photos and video, a "cinematic but steady" motion system (3D, pinned chapters, reveals), per-device fold checks and a verification loop. Use it whenever someone asks for a landing page, home page, hero section, scroll story, marketing site, "make it premium / cinematic / rich / not generic / award-level", wants inspiration or references explored ("look at this site / reel / video"), wants several design versions to choose from, or asks why a page looks templated. Use it even when they never say "landing page", for example "make the first impression better" or "add 3D like this reel". For Rent-a-Home, also load rent-a-home-design: its house rules win.
---

# Premium landing craft

How we get from "make it premium" to a page that feels designed, true to the product and stable on every device. The house rules for this project live in the `rent-a-home-design` skill and `docs/design/DESIGN_DIRECTION.md` (§4.5.1 is the landing motion exception). This skill is the *method*; those files are the *law*. When they disagree, the law wins and you tell the user.

## The loop at a glance

1. **Frame**: the page's job, who arrives, and their questions in order. This gives the section map.
2. **Gather**: collect references, then extract each one's *technique* (mechanism + numbers), never its look.
3. **De-generic**: name the template patterns you will not use and what replaces them.
4. **Diverge**: build 2–3 directions with different concepts and one signature moment per chapter.
5. **Media**: vet every photo and video on a contact sheet. Check licence, relevance and that captions are honest.
6. **Motion**: chapters move, components stay still ("cinematic, but steady").
7. **Frame per device**: decide what must be visible on the first screen at 390 / 768 / 1024 / 1440.
8. **Verify**: run the layout audit, scroll probes, a few low-scale screenshots, the console and the house checklist.
9. **Report and converge**: be honest about passes, fixes and rule conflicts. Let the user pick, then blend.

Do not skip 1 and 9. A beautiful page that answers the wrong questions, or a report that hides a rule break, costs more than it saves.

## 1. Frame: questions before pixels

Write a short table: user type → their questions, most urgent first (see `docs/design/LANDING_IA.md` for the Rent-a-Home version). Then order the sections so each one answers the next question a visitor has. Typical order for a marketplace:

> find (search) → what is available now → why trust it → how it works → what it is like inside → where/how far → total cost → honesty of media → supply side (owners) → remaining doubts → footer

Every section must be able to finish the sentence "this answers: …". A section that only looks nice either gets a job (the gallery became "photographed as it is") or goes. Missing filters that matter locally belong in the hero search (for Dhaka: *For women / men*).

## 2. Gather ideas: "scraping" done properly

Look widely, then keep only mechanisms. Sources and how to read them are in `references/reference-sources.md`. The short version:

- Open the reference in the browser. For a video or reel, close pop-ups without signing in. Take 4–5 screenshots a few seconds apart to read the motion. Read the caption, because creators often give the recipe in numbers.
- Log each idea as **Technique → mechanism → numbers → how it becomes ours**. Example: *Page colour follows the section → IntersectionObserver at the screen middle + one CSS variable per section → 320 ms cross-fade → pale Dhaka tints (sky, warm, mint, plaster) on opacity layers.*
- Translate the *object*, not the style. In the reel, a cosmetic tube turned as you scrolled. Our equivalent is a clay model of an ordinary six-storey Dhaka block whose vacant windows light up.
- Never copy another site's code, copy, photos or signature effect, and never adopt a whole brand system. If a reference's effect *is* their brand, take only the underlying principle.
- Check the licence of any tool or asset before using it. Downloading or installing a third-party file needs the user's yes. Paid assets are the user's purchase decision; give a recommendation with the trade-offs (see the icon example in `references/reference-sources.md`).

## 3. De-generic checklist

Before building, write down what you refuse and the replacement:

| Template pattern | Do instead |
|---|---|
| Centred hero + eyebrow + 3 feature cards | Image- or video-led hero, headline left, search usable on the first screen |
| Gradient blobs, purple→blue, glows | Gradients only from the scene (sky fade, dusk), pale section tints |
| Uniform grid of identical cards | Deck, collage, bento with 2–3 sizes, columns at different speeds |
| Fade-up on everything, hover-scale on cards | One different designed moment per chapter; cards lift 2 px |
| Invented numbers, testimonials, logos | Explain the method; mark sample data as sample |
| Hype copy, all-caps tracked eyebrows | Plain, specific sentences in sentence case; verb + object CTAs |
| Emoji or mixed icon sets | One icon set per context |
| Stock luxury imagery | Ordinary local life, photographed well |

## 4. Diverge, then converge

Build 2–3 complete directions, not one page with options. Each gets its own concept, type pairing and signature moments (catalogue: `references/technique-catalogue.md`). Put them behind an index page so the user can compare. The user then usually blends: "V2's premium feel, V1's hero, V3's gallery". Build that blend as a new version and keep the old ones for reference.

## 5. Media vetting

Every picture is a decision, never "the first result". Process and criteria are in `references/media-vetting.md`. In short:

- Generate a contact sheet (`scripts/contact_sheet.py`) and compare candidates side by side.
- Reject anything off-place: luxury, Western interiors, attics.
- Hotlink free-licence photos and videos for prototypes (Unsplash `?w=&q=80&auto=format&fit=crop`, Pexels video files). Check that each video actually plays (readyState 4).
- Captions describe the picture, never a place you have not verified.
- Listing photos are always real. AI art goes only on clearly non-listing illustration, and tell the user when generation credits are spent.

## 6. Motion: cinematic, but steady

The page moves, and the components do not wobble. That is what reads as premium and professional rather than playful.

- **Moves:**
  - chapter stages: video, a 3D model, a window zoom-through, a card deal, gallery columns
  - text arriving once, masked by line or word
  - pale page tints
- **Still:**
  - nav, search, buttons, chips, fields, cards at rest, FAQ and footer
  - none of them tilt, follow the cursor (magnetic), overshoot (elastic/back), skew or shake
  - cards may lift 2 px, and their photo may ease to scale 1.03
- **Numbers:**
  - UI feedback 120/200/320 ms
  - reveals 600–1000 ms
  - page-load intro ≤ 2.4 s
  - at most 3 pinned chapters, each ≤ 2.6 screen heights
- **Only allowed loops:** the muted hero video and the freshness pulse (≤ 3 cycles).
- **3D:** one model per page.
  - Load it after first paint: on idle, or when the reader is ~900 px away.
  - Pause it off-screen.
  - Show a photo fallback under reduced motion, Save-Data or no WebGL.
  - Anchor HTML chips to 3D points by projecting them every frame. The chips stay crisp and accessible.
- **Reduced motion:** everything visible at rest, no autoplay, no WebGL, no pinning.

Implementation patterns (GSAP + ScrollTrigger + SplitText + Lenis, sticky stage, view-offset so the model sits opposite the text, opacity tint layers) are in `references/technique-catalogue.md`. In the prototypes, `data-motion="steady"` on `<html>` switches the shared script into this mode.

**Performance is part of the look.** A page that stutters never reads as premium. Budget: LCP ≤ 2.5 s, CLS ≤ 0.05, INP ≤ 200 ms, 60 fps while scrolling, no long task over 50 ms during scroll. Load WebGL, maps and video after first paint, pause them off-screen, cap device pixel ratio (2 desktop, 1.5 phone), give every image width and height. Measure it (section 8), don't assume it.

**Real-site states.** Every page gets a short preloader (first visit only, real progress), skeletons for media still loading, and empty, error and offline states. Lists of results get proper paging: about 20 at a time, page number in the URL, the scroll position kept when the reader comes back.

## 7. Frame per device

**Phone gets its own specialist.** Hand phone layouts to a phone-expert subagent (fold content, thumb reach, 44 px targets, compact page: side-by-side rows or horizontal scroll with a peek instead of long stacks, shorter pinned chapters). Don't edit the same file at the same time as it.

Decide, per width, what the first screen must contain: the headline, the whole search card with its button, and one trust cue. Measure it instead of eyeballing it: the search button's `getBoundingClientRect().bottom` should be less than `innerHeight` at 390×844, 768×1024, 1024×768 and 1440×900. On phones, put text in a glass panel at the bottom of sticky chapters and pull the 3D camera back (about ×1.2). Hide decorative floaters that would cover the subject.

## 8. Verify

Use few, purposeful checks, and keep screenshots small (scale 0.4–0.5):

1. Load `scripts/layout-audit.js` and run `RAH_AUDIT()` at each width. It must report no horizontal overflow, no overlaps and no text under 12 px, and it gives you the type scale.
2. Probe pinned and sticky chapters without fighting smooth scroll. Stop Lenis, then use native `scrollTo` to a fraction of the chapter (snippet in `references/technique-catalogue.md`). Wait about 2.5 s before you take the screenshot.
3. Read console errors after load and after each probe.
4. Measure smoothness: a `PerformanceObserver` for `longtask`, `largest-contentful-paint` and `layout-shift`, plus frame times collected with `requestAnimationFrame` while a script scrolls the whole page. Report the 95th-percentile frame time and the longest task.
5. Run the house review checklist. Name what was not run (axe, Lighthouse, Figma comparison, Bangla).

If a check fails, fix it and re-check only that spot.

## 9. Report and converge

Report in the user's language, short and concrete. Cover:

- what changed
- where the page answers each user question
- what passed (with the evidence)
- what you fixed
- what you could not check

If the user's wishes and the house rules conflict, show them side by side in a table and ask for **one** decision (for example, "write a landing exception" vs "tone it down"). Save durable preferences to memory.
