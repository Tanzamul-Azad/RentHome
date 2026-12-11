# Reference sources and how to mine them

## Where to look

| Kind | Sources | What to take |
|---|---|---|
| Award galleries | Awwwards (Sites of the Day), Godly, Land-book, Lapa Ninja, SiteInspire | Chapter structure, hero framing, type pairing ideas |
| Technique write-ups | Codrops (tutorials and demos), GSAP showcase and forums, Three.js examples | Mechanisms with working numbers |
| Reels and shorts | Instagram, Facebook and TikTok "how I built this" posts | The caption recipe (often 3–5 numbers), plus the motion read from frames |
| Category leaders | Airbnb, SpareRoom, NoBroker, Zillow, Bproperty | Trust patterns, search UX, what users already expect |
| Local reality | Facebook rental groups, To-Let posters, bus and rickshaw routes | The questions and words real renters use |
| Media | Unsplash, Pexels (photo and video) | Free-licence photos and video for prototypes |
| Components | shadcn/ui, Magic UI, React Bits, Aceternity (landing only) | Effects to rebuild in our own code, with a licence note |

## How to read a reference

1. Open it in the in-app browser. Close sign-in pop-ups with their close button; never sign in.
2. For video, take 4–5 screenshots 4–5 s apart at scale 0.5. Name what moves, what stays and what changes colour.
3. Read the caption or article for the recipe.
4. Write one log line per idea:

| Technique | Mechanism | Numbers | Ours |
|---|---|---|---|
| Colour follows section | IO at screen middle, CSS variables per section | 600 ms in the source; we use 320 ms | Pale tints on opacity layers |
| Product turns as you scroll | Sticky 3D object, text alternates | 0.2–0.6× for floaters | Clay Dhaka block, vacant windows glow |

5. Check the licence before using any asset or package. Record it in `THIRD_PARTY_NOTICES.md` when it ships.

## Evaluating a tool someone sends (example: Jiggicons, Dec 2026)

- **What it is:** 6,039 animated icons with spring motion and spatial sound. 80 are free; the full set is a one-time purchase. The runtime is MIT; the icons are under the Jiggicons terms (commercial use allowed; no redistribution as icons).
- **Fit test against house rules:**
  - "One icon set per context"
  - "components stay still"
  - "no sound"
  - "Lucide + custom Dhaka set"
- **Verdict template:** where it would help (one or two feedback moments, sound off), where it conflicts, what it costs, and a recommendation. The purchase is the user's decision.
