# packages/ui: the design system

Tokens, Tailwind preset and React components (shadcn/ui on Radix) shared by `apps/web` and `apps/admin`.

**Status:** not scaffolded yet. The visual source of truth today is the landing prototype
(`prototype/v4-blend.html`, `prototype/shared/shared.css`) and `docs/design/DESIGN_DIRECTION.md`.

Planned layout:

```
src/
  tokens/        colour (Option E "Midnight & Off-white"), type roles, radius, elevation, motion
  tailwind/      preset that maps the tokens to Tailwind theme keys
  components/    Button, Chip, FreshnessBadge, EvidenceChip, ToLetTag, PriceTotal, ListingCard, Sheet, ...
  icons/         Lucide re-exports + the custom Dhaka icon set
```

Rules (from `.claude/skills/rent-a-home-design`):
- Components use tokens only. No literal hex values, no `transition: all`.
- Every component ships all states: default, hover, focus-visible, pressed, disabled, loading, empty, error, unknown value.
- Every string comes from `packages/i18n` (bn + en). Never hard-code UI text here.
- A component imported from a third party becomes reviewed source here and is listed in `THIRD_PARTY_NOTICES.md`.
