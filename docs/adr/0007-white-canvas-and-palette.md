# ADR 0007: A white page and the maroon, navy and white palette

Date: 13 Dec 2026 · Status: accepted · Founder decision

**Context:** The app pages used a warm off-white canvas (`#F6F4EF`) and beige tints, while the landing page uses white. The founder found that inconsistent. They saw beige as off-brand: the palette is maroon, navy/midnight and white. They also found pages where different kinds of information sat as plain text on one ground, so the main thing did not stand out.

**Decision:**
- Option E is locked: midnight `#0F1F34` and navy `#1A3358` for weight, maroon `#6B1428` for the one accent, and a white page.
- `--color-canvas` is `#FFFFFF` on every page, as on the landing.
- The tints move to the landing's cooler values:
  - sky `#EDF2F9`
  - mint `#EAF4EE`
  - warm `#F8EEF0`, now a maroon blush
  - plaster `#F2F4F8`, now cool
  - subtle `#F1F3F7`
- Hierarchy comes from grouping. Each kind of information sits on its own ground: a tint, a midnight panel or a bordered white card. On a white page, cards carry a hairline border.

**Consequences:**
- "Never dull" (design skill §2b) is met with coloured section grounds and panels on a white page, not with a tinted canvas.
- Components that relied on white cards standing out against beige now need a border or a tint. New screens are reviewed for this.
