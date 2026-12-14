# Design and frontend toolkit: what to use, for what, and under which licence

> Checked 10 Dec 2026 by reading each project's site/README. Star counts, prices and licences change, so re-check before buying or shipping.
> Verdicts: **Adopt** (use now) · **Trial** (try on one surface) · **Reference** (read, don't install) · **Avoid**.

---

## 1. Agent skills (to stop "AI-slop" UI)

| Skill | What it really is | Runs code? | Verdict | How we use it |
|---|---|---|---|---|
| **Anthropic `frontend-design`** (anthropics/skills, ~207k★) | Markdown guidance: identify subject and audience, plan palette, type and layout *before* building, a list of AI-tell patterns to avoid, one bold place and everything else quiet | No | **Adopt** | Base taste layer for all UI work |
| **Impeccable** (pbakaus/impeccable, ~125k★, Apache-2.0) | 24 steering/review commands (`critique`, `audit`, `polish`, `quieter`, `bolder`…) + a deterministic slop detector (~60 rules, no LLM) + optional edit hook | **Yes**: downloads an engine binary to `~/.impeccable/bin`; hooks; **telemetry on by default** | **Trial** (detector + `critique`/`audit`) | Run `npx impeccable detect` on built pages; turn telemetry off; skip the auto-hook at first |
| **Taste Skill** (Leonxlnx/taste-skill, ~128k★, MIT) | Builds company marketing sites: business-type classification, dealt palettes/fonts/heroes, headless-Chrome checks at 4 widths, a finish gate | **Yes**: Node scripts, Chrome, a Stop hook | **Reference** | Borrow its rules (4 widths, one section per screen, no scroll-jacking, real photos, ≤ 2 hero actions). Its Stop hook would fight our other tools. |
| **Hallmark** (Nutlope/hallmark, ~69k★, MIT) | Anti-slop skill with a non-waivable "floor" (tokens only, no `transition: all`, focus-visible, reduced motion, **never invent metrics/testimonials/logos**), 50 themes, browser lint | **Yes**: Node, optional Puppeteer; optional Together AI key | **Reference** | Its floor rules are in our project skill; its themes are not our brand |
| **Unslop** (heydamir/unslop, ~28k★, **CC BY 4.0**: credit required if content is reused) | Audit → 5-line direction → 9 ordered fix passes (spacing, colour, icons, copy, type, layout, details, visuals, motion) | Optional Playwright/ffmpeg scripts | **Trial** for audits of finished screens | Use `/unslop` on a built screen before review. Our skill paraphrases its pass order with credit. |
| **UI UX Pro Max** (nextlevelbuilder, ~162k★, MIT) | Searchable data of 80 styles, 194 palettes, 74 font pairings, industry rules; generates a design-system starter | **Yes**: npm CLI + Python script | **Reference / one-off** | Useful during moodboarding to *explore* palettes and pairings; output must still pass our own brand review |
| **awesome-design-md** (VoltAgent, ~139k★, MIT) | 130+ DESIGN.md files extracted from real brands (Linear, Stripe, Vercel…) | No | **Reference only** | Learn the *format* for our own `DESIGN.md`. **Never ship another company's look.** That is a brand and trust problem. |
| **Playwright CLI** (microsoft/playwright-cli, Apache-2.0) | Token-efficient browser automation with agent skills | Yes (Node 20+) | **Adopt** | Screenshot every page at 390/768/1024/1440 for visual review and slop checks |
| **shadcn MCP** | Lets the agent browse/install from shadcn-compatible registries (shadcn, React Bits, Aceternity, Magic UI) | Yes (npx) | **Adopt** | Pull components into `packages/ui` through one channel |

**Recommended stack (small, non-conflicting):** Anthropic `frontend-design` + **our project skill** (`.claude/skills/rent-a-home-design`) + Impeccable detector + Playwright CLI + shadcn MCP. Several skills that each claim top priority and install their own hooks will fight each other, so read the others but don't install them all.

---

## 2. Component and motion libraries

| Library | Offers | Licence / price | Tech | Verdict |
|---|---|---|---|---|
| **shadcn/ui** | ~70 accessible base components, Blocks, Charts, registry, MCP | Free, open source | React, Tailwind, Radix | **Adopt**: foundation of `packages/ui` |
| **React Bits** (reactbits.dev) | 215+ animated text effects, animations, components, **63 backgrounds** | **MIT + Commons Clause**: commercial use in our product is OK; you may not resell or redistribute the components themselves. Pro is a paid one-time purchase. | React, TS/JS, CSS or Tailwind; shadcn registry `@react-bits` | **Trial**, landing page only |
| **Magic UI** | 150+ animated components | **MIT** (free); Pro paid | React, TS, Tailwind, Motion | **Trial**, landing page only |
| **Aceternity UI** | ~100+ free components, 200+ paid blocks, templates | Free tier OK for commercial end products; paid from $169 one-time; no resale of source | React, Next, Tailwind, Motion; `@aceternity` registry | **Trial**, selectively; many effects are heavy |
| **Motion** (motion.dev, ex-Framer Motion) | Layout, gesture, scroll, exit animations; 3.2 KB mini `animate`; LazyMotion | Core free and open source; Motion+ $399 one-time (optional) | React / JS / Vue | **Adopt**: the single animation library in the app |
| **Rive** | Interactive vector animations with state machines; tiny files | Runtimes MIT; **free editor exports show a Rive splash**, so production needs a paid seat (Cadet $9/seat/mo) | Web/React runtime, `.riv` files | **Adopt** for the hero To-Let → card story and empty-state illustrations |
| **Tremor** | 35+ chart/dashboard components, 300+ blocks (paid) | Components open source (licence not confirmed); joining Vercel | React, Tailwind v4, Recharts, Radix | **Trial** for the lister dashboard; shadcn Charts is the alternative |
| **Uiverse** | Community CSS/Tailwind UI elements | Site blocked our fetch; check licence per element | CSS / Tailwind | **Reference** |
| **Unicorn Studio** | No-code WebGL effects and embeds | Not confirmed (site is JS-only) | WebGL | **Avoid in app**; maybe one landing visual if very light |
| **Motion Brew** (from your screenshot) | Free animated React components with copy-code + AI prompts | URL not found in our check | React | **Find the URL, then Reference** |
| **img2threejs** | Image → three.js scene | Not found in our check | three.js | **Avoid** (3D weight is wrong for BD mobile) |

### Hard rules for using these libraries

1. **Effects live on the landing page only.** Product surfaces (search, listing, chat, dashboards, admin) use plain shadcn + Motion micro-interactions.
2. **Bangla text-splitting bug:** most "SplitText"/typewriter effects split strings by character, which **breaks Bangla conjuncts** (যুক্তাক্ষর) and vowel signs. Split by **grapheme cluster** (`Intl.Segmenter('bn', { granularity: 'grapheme' })`) or by **word**, and test every text effect with real Bangla.
3. **Performance budget wins over any effect.** WebGL/canvas backgrounds load lazily after LCP, pause off-screen, are disabled under `prefers-reduced-motion` and Save-Data, and are replaced by a static image on low-end devices.
4. **Install through the shadcn registry** so every component lands as source in `packages/ui` and is code-reviewed like our own.
5. Keep a `THIRD_PARTY_NOTICES.md` listing every copied component and its licence.

---

## 3. Icons

| Set | Count | Licence | Verdict |
|---|---|---|---|
| **Lucide** | ~2,180 | ISC | **Adopt** as the UI icon set (1.5 stroke, 20 px default) |
| **Tabler** | ~6,900 | MIT | Fallback for missing glyphs (match stroke weight) |
| **Phosphor** | — | (not confirmed in check; MIT per general knowledge) | Alternative if we want duotone |
| **Custom Dhaka set** | ~20 | Ours | **Commission**: gas line, cylinder, IPS/generator, water tank, lift, female-only, bachelor, mess meal, rickshaw distance, To-Let sign, freshness pulse. Draw on the same 24 px grid and stroke as Lucide. This is our brand signature, like Airbnb's category icons. |

**Never** use emoji as icons. Use one set at one size per context.

---

## 4. Inspiration sources

| Site | Use it for | Notes |
|---|---|---|
| **Mobbin** | Real app flows: search, filters, listing detail, chat, onboarding, dashboards | Pro ~$10/mo (yearly) and includes an MCP; worth it during design phases |
| **Navbar Gallery** | Header patterns; has a **Real Estate** filter (8 examples) | Free |
| **Awwwards** | Landing-page craft, scroll storytelling, motion | Free browse |
| **Godly → recent.design** | Motion and launch-video references | godly.website now redirects to recent.design |
| **Siteinspire** | Typography and editorial layouts | Free |
| **backgrounds.supply** | Hero/section backgrounds | Free backgrounds are licensed for commercial web use, no attribution; not as a logo |
| **GetLayers** | AI-prompt "layers" (has Real Estate category) | Free layers are **for trying only**; commercial use needs a paid plan |
| **CollectUI** | Daily UI feed | Low priority |
| **Dribbble / Pinterest / Behance** | Mood, illustration, colour | Concept shots are often unbuildable. Use them for mood, not UX. |
| **Refero, Land-book, Lapa Ninja** | UI references, landing pages | Blocked our automated check; open them manually |

---

## 5. Imagery and video tools

| Need | Approach |
|---|---|
| Listing photos | **Real only.** Owner or field-staff phone photos with a guided shot list; EXIF stripped. Never AI-generated or AI-"enhanced" beyond exposure and crop. |
| Brand / landing photography | A small **real shoot** in the pilot area: streets, mess rooms, students, owners (signed consent). This is the most valuable trust asset. |
| Illustrations / abstract scenes | AI image tools allowed for **non-listing** brand art, clearly not depicting a specific property. Check each tool's commercial terms. |
| Motion | Rive for interactive pieces; short MP4/WebM loops (≤ 1.5 MB mobile, poster first) for ambient video |
| To-Let lettering | Commission a Dhaka sign painter or Bangla letterer for the logo/wordmark and the To-Let motif. Authentic, ownable, and press-worthy. |

The landing uses a portrait and two landscape WebP sizes of the existing Dhaka sunset poster. Source and licence are recorded in [the media notices](../../THIRD_PARTY_NOTICES.md).
