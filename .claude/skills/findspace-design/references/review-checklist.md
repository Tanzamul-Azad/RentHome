# UI review checklist

Run this before marking any screen done. Every "No" is fixed or waived in writing with a reason.

## Trust
- [ ] Price shows the true monthly total and its basis; no "Negotiable" / "Call for price"
- [ ] Unknown values are labelled, not hidden
- [ ] Evidence chips name the check and date; no bare "Verified"
- [ ] Freshness visible on every listing card/detail
- [ ] No invented numbers, testimonials, ratings or logos
- [ ] No exact address, pin, phone, NID or document visible in public UI
- [ ] Sponsored content labelled and visually distinct

## Layout and shape
- [ ] No card inside a card; max two container levels
- [ ] Radius tokens used by meaning; nested radius = outer − padding
- [ ] Grouping by whitespace/hairlines before boxes
- [ ] Left and right content edges equal; container capped
- [ ] Hero (if any): image-led (real Dhaka subject), headline + one sentence + ≤ 2 actions; search card usable above the fold (straddling the hero edge)
- [ ] App screen: one bold moment, everything else quiet. Landing: one different moment per chapter
- [ ] Depth devices (straddle, bleed, fade, float, annotation) used on purpose, max one straddle per viewport; no Dribbble presentation frame shipped
- [ ] No horizontal scroll at 390 / 768 / 1024 / 1440

## Colour and type
- [ ] Tokens only; no literal hex in components
- [ ] ≤ 1 gradient surface, same hue family; no purple→blue, gradient text, glows
- [ ] Contrast ≥ 4.5:1 text, ≥ 3:1 large text/icons
- [ ] Approved fonts; weights 400/500 (600 rare)
- [ ] Sentence case; no tracked caps eyebrows, no decorative middle-dots; at most one expressive headline device (To-Let tag word or serif-italic phrase) per landing section, none in app screens
- [ ] Bangla line-height 1.6–1.75; Bangla numerals and lakh grouping in `bn`
- [ ] Tabular figures for prices

## Icons and imagery
- [ ] Lucide / custom Dhaka set only, one size and stroke per context
- [ ] No emoji icons, no icon tile above every heading
- [ ] Listing photos are real; AI art only for non-listing illustration
- [ ] Images sized, AVIF/WebP, lazy below the fold, blur placeholder

## Copy
- [ ] Bangla and English present and natural (native-speaker read)
- [ ] CTAs are verb + object
- [ ] No hype words, exclamation marks, greeting headlines
- [ ] Errors explain cause and fix

## Motion
(Landing pages: check against DESIGN_DIRECTION §4.5.1 instead of the duration, reveal and loop lines below.)
- [ ] Only opacity/transform animated; no `transition: all`
- [ ] Durations from 120/200/320 ms scale, single easing
- [ ] One page-load moment; no per-section fade-ins, text parallax, scroll-jacking, card hover-scale
- [ ] Loops limited to freshness pulse (≤ 3 cycles) and skeletons
- [ ] Reduced motion / Save-Data: all content visible at rest, no autoplay, no WebGL
- [ ] Bangla text effects split by grapheme or word, tested with conjuncts

## States and access
- [ ] Default, hover, focus-visible, pressed, disabled, loading, empty, error, offline, unknown
- [ ] Keyboard path complete; visible focus
- [ ] Screen-reader labels in bn and en
- [ ] Touch targets ≥ 44 px

## Performance
- [ ] LCP ≤ 2.5 s (mid Android, 4G); CLS ≤ 0.1
- [ ] Initial JS ≤ 170 KB gz on public pages
- [ ] Heavy effects lazy after LCP and paused off-screen
