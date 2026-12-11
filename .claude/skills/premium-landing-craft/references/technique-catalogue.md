# Technique catalogue

Signature moments we have built and tested, with the mechanism and the numbers. Use **one per chapter** and do not repeat a moment on the same page. Each entry says what it is for, so you pick it for a reason and not for decoration.

## Contents
1. Stack and shared harness
2. Hero moments
3. Chapter moments
4. Steady component behaviour
5. Testing snippets

## 1. Stack and shared harness

- GSAP 3 + ScrollTrigger + SplitText (mask, autoSplit) + Lenis (`lerp: 0.09`), all from the jsdelivr CDN for prototypes.
- Three.js r170 `build/three.module.min.js`, loaded with dynamic `import()`, never at page load.
- Rent-a-Home prototypes share `prototype/shared/shared.js` / `shared.css`:
  - `RAH.start(heroTimeline)` sets up smooth scroll and reveals: `[data-reveal="lines|words|chars"]`, `[data-fade]`, `[data-img-reveal]`, `[data-count]`, `[data-stagger]`, `[data-hover-list]`, `[data-rotate]`.
  - Put `data-motion="steady"` on `<html>` to get the landing rule: no tilt, no magnetic pull, no blur, short rises.

## 2. Hero moments

**Full-bleed video in a thin frame.** For: an instant sense of place.
- A muted, looping video fills the screen inside a 10 px white frame with 28 px corner radius.
- A bottom and top shade keeps text readable.
- The headline and search sit inside the frame.
- Intro: the frame opens from `inset(46% 26%)` with clip-path over 1.7 s, and the video scales from 1.15 → 1.
- On scroll, the frame tucks into a card (`inset(3% 2% 7% 2% round 34px)`) and the copy lifts away.
- Pass a smaller video file on phones. Under reduced motion, show the poster image only.

**Lens reveal.** For: "look inside" curiosity.
- `clip-path: circle(var(--r) at var(--x) var(--y))` on a room photo above the city video.
- Radius 0 → 170 px on pointer enter. The position follows the pointer with a 0.6 s ease.
- The label is in sentence case.
- On touch, the lens drifts slowly for 3 cycles and then stops.

**Rotating word.** For: one expressive word.
- `inline-flex`, height 1.06em, `vertical-align: -.17em`, overflow hidden.
- The words swap with yPercent ±120.

## 3. Chapter moments

**Card deal and fan.** For: "what is available now".
- Pin the section with `+=220%`.
- Cards rise from below, rotated ±6°, and stack.
- On desktop they then fan out: `x = (i - mid) * min(310, vw/(n+.6))`, a small arc, rotation (i-mid)*5.

**Word fill.** For: the trust statement.
- SplitText into words, opacity .14 → 1 scrubbed from `top 78%` to `bottom 42%`.
- Inline image pills grow with `scaleX` from the left.

**Window zoom-through.** For: city to a real room.
- Pin `+=260%`. The city photo scales to 2.6.
- A glowing window (`clip-path: inset(43% 33% 49% 61%)`) opens to full screen on the room photo.
- Annotation pins draw in: dot → leader line → evidence chip.
- The glow pulses 3 times, no more.

**3D model with anchored chips.** For: "how we check" (the reel pattern).
- A sticky stage (`position: sticky; height: 100vh; margin-bottom: -100vh`) holds a canvas.
- Four text steps at 85vh scroll past it, alternating left and right.
- Scroll is scrubbed into a plain state object `S = {rot, glow, focus, zoom, lift, cost, shift}`. The render loop reads it.
- `camera.setViewOffset(w, h, -shift * w * .2, 0, w, h)` moves the model to the side opposite the text. On mobile, shift is 0 and the camera pulls back ×1.22.
- Chips (To-Let tags, "Owner confirmed 6 h ago", move-in total) are HTML. Each frame, project the 3D point to the screen and set the chip's `translate()`.
- Decorative "ingredients" (paper To-Let tags, a key token, an SMS bubble) drift at 0.2–0.6× scroll with ≤ 8° 3D rotation. Hide them on phones.
- The model is procedural clay (`MeshStandardMaterial`, roughness .93) with soft shadows (PCFSoft, a ShadowMaterial ground at .13) and ACES tone mapping.
- Local details carry the authenticity: ground-floor parking on pilotis, sunshades over windows, grilled balconies, a stair room, black water tanks.
- Code: `prototype/shared/building3d.js`.

**3D beats (choreography).** For: making a model *perform*, not just turn.
- Give each beat its own verb, so no two steps look alike: assemble (floors drop into place from a loose stack as the stage arrives), turn, light up, dive in (camera target lerps to an anchor inside one flat while the radius shrinks), open (a hinged wall group swings ~100° and a warm point light fades up on furnished interior), pull back, split (floors rise apart by index × 0.62 and one slides out like a drawer).
- Build the model so these are cheap: one `Group` per floor, the opening wall as its own hinge group, anchors (`Object3D`) for the room and the cost chip.
- Write the scrub timeline in *vh of scroll* (steps × step height − one screen) so every beat lands while its text crosses mid-screen. Fade the To-Let chips out during the dive and the cost beat.
- Never leave the model in a void: set it in a place (a street diorama). Keep the sides the camera looks from open (road, lane, low trees), put tall neighbours behind and to the far side, draw their windows once on a canvas texture and tile it, make them softer than the subject, rotate the whole diorama rather than the model, grow neighbours with the same build value, and set the fog colour from the live page tint so the edges melt into the page.

**Real 3D map.** For: "where is it, and how far from my campus".
- MapLibre GL (BSD) from the CDN, OpenFreeMap `positron` style (no key; keep the OSM attribution). Load it ~700 px before the viewport.
- Realism: recolour background/water/parks/residential, white roads, `fill-extrusion` from the `building` source layer with height-based colour, `setSky` (sky, horizon, haze) and `setLight` warm sun; pitch 60, bearing −24.
- One flight from flat city to the area when the map comes into view; afterwards it moves only when the reader picks an area or campus (`cameraForBounds` of campus + area).
- Pins are HTML markers (card, stem, base dot) that drop in after the flight: base scales, stem grows, card rises (expo out, 90 ms stagger). Dots grow from radius 0.
- Privacy: zones and dots shifted up to 200 m; never a home's position. `cooperativeGestures` so the page scroll never gets trapped.
- Check every coordinate against OSM's own place and POI points (`querySourceFeatures('openmaptiles', {sourceLayer:'place'|'poi'})`).
- Class-name hygiene: marker parts get unique names (a `.foot` base dot once inherited the footer's styles).

**Loading states.** `prototype/shared/loading.{css,js}`.
- Preloader: first visit per session only, tracks real work (fonts, hero poster, first video frame), max 1.6 s, min 0.45 s, skipped for reduced motion and Save-Data; exposes `RAH_READY` so the intro starts as it lifts.
- Skeleton shimmer on any media box whose image is still loading, then a 320 ms fade-in.

**Page tint follows the section.**
- Fixed layers, one per tint, behind the page (`z-index: -1`).
- An IntersectionObserver with `rootMargin: '-50% 0px -50% 0px'` turns on the layer named in the section's `data-tint`.
- The layers cross-fade on opacity in 320 ms. Never animate `background-color`.

**Parallax columns gallery.** For: the honesty of photos.
- Three columns move by `yPercent` -18 / +10 / -30 across the section.
- A mask fades the top and bottom.
- Hovering one photo dims the others to .5 and shows its caption. The photo itself does not scale.

**Poster to proof slider.** For: before/after (paper To-Let vs a checked listing).
- Two layers with a clip at the cursor's x on desktop, drag on touch, and one auto hint sweep.

**Hover list with a following image.** For: areas and categories.
- Rows show an underline on hover. An image follows the cursor and reveals with a clip.
- In steady mode the image does not rotate. On touch, the image is hidden.

**Live calculator.** For: true cost.
- A range input drives transform-based bars (`scaleX`) and a total that counts in 320 ms. The total is an `aria-live` region.

**SMS exchange.** For: owner effort.
- Three bubbles appear one by one (opacity + 16 px rise, 320 ms, 0.5 s stagger). Bubbles use `width: fit-content`.

## 4. Steady component behaviour

- Cards lift with `translate: 0 -2px` (the independent property, so it does not fight GSAP transforms). Shadow and sheen change, and the photo inside eases to scale 1.03.
- The custom cursor shows only over `[data-cursor]` media. Otherwise the native cursor is used.
- Footer:
  - a CTA row with two actions
  - a brand column with one line and a language toggle
  - four link columns (renters, owners, areas, company)
  - a legal row and a faint oversized wordmark
  - links get 44 px rows on mobile
  - no invented social proof

## 5. Testing snippets

```js
// Stop smooth scroll, then jump to a fraction of any section or pinned chapter
RAH.lenis.stop();
window.at = async (sel, f) => {
  const e = document.querySelector(sel), t = e.getBoundingClientRect().top + scrollY;
  scrollTo(0, t + (e.offsetHeight - innerHeight) * f);
  await new Promise(r => setTimeout(r, 2500));
  return scrollY;
};
// GSAP-pinned sections: use the ScrollTrigger's own start and end
window.go = async (id, f) => {
  const st = ScrollTrigger.getAll().find(s => s.pin && s.trigger && s.trigger.id === id);
  scrollTo(0, st.start + (st.end - st.start) * f);
  await new Promise(r => setTimeout(r, 1800));
};
// First-screen check
document.querySelector('#search .go').getBoundingClientRect().bottom < innerHeight
```

Lenis `scrollTo(..., {immediate:true})` is unreliable for testing. Use native scroll.
