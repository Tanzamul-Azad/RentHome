# packages/ui: the design system

Design tokens and shared React components for `apps/web`.

| Export | What |
|---|---|
| `@renthome/ui/styles.css` | Tokens as a Tailwind 4 `@theme`: Option E colours (`ink`, `navy`, `accent`, `subtle`, `fresh-*` …), radius `xs`–`xl`, shadows, easing, keyframes, base styles, reduced-motion handling. Import it after `@import 'tailwindcss'`. |
| `@renthome/ui/cn` | Class merging (clsx + tailwind-merge). |
| `@renthome/ui/fresh-chip` | Freshness chip. It pulses three times, only for confirmations under 24 hours old. |
| `@renthome/ui/evidence-chip` | A named, dated check ("Owner permission · 7 Dec"). It is never a bare "Verified". |
| `@renthome/ui/skeleton` | Loading placeholder with shimmer. |

The visual source of truth is still the landing prototype (`prototype/v4-blend.html`) and `docs/design/DESIGN_DIRECTION.md`.

**Rules** (from `.claude/skills/rent-a-home-design`):
- Components use tokens only. No literal hex values. Animate only `opacity` and `transform`.
- Components take strings as props, so text never lives here. Strings come from `packages/i18n`.
- A component taken from a third party becomes reviewed source here and is listed in `THIRD_PARTY_NOTICES.md`.
