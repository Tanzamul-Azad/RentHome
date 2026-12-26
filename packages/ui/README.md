# packages/ui: the design system

Design tokens and shared React components for `apps/web`.

| Export | What |
|---|---|
| `@findspace/ui/styles.css` | Tokens as a Tailwind 4 `@theme`: Option E colours (`ink`, `navy`, `accent`, `subtle`, `fresh-*` …), radius `xs`–`xl`, shadows, easing, keyframes, base styles, reduced-motion handling. Import it after `@import 'tailwindcss'`. |
| `@findspace/ui/cn` | Class merging (clsx + tailwind-merge). |
| `@findspace/ui/fresh-chip` | Freshness chip. It pulses three times, only for confirmations under 24 hours old. |
| `@findspace/ui/evidence-chip` | A named, dated check ("Owner permission · 7 Dec"). It is never a bare "Verified". |
| `@findspace/ui/skeleton` | Loading placeholder with shimmer. |
| `@findspace/ui/button` | `Button` (primary, secondary, quiet, danger, on-dark; a `loading` state that blocks double clicks) and `buttonStyles` for links that look like buttons. |
| `@findspace/ui/field` | `Field` and `FieldSet` (label, hint, error read out with the field), `TextInput`, `PasswordInput` (show/hide), `PhoneInput` (+88, Bangla digits, grouping), `normalisePhone`. |
| `@findspace/ui/choice` | `ChoiceCards` (radio cards), `ChoiceChips` (pill checkboxes or radios), `CheckRow` (consent checkbox). Native inputs, so keyboard and forms work without JavaScript. |
| `@findspace/ui/otp-input` | The 6-digit code box: one input drawn as boxes, SMS autofill, paste, Bangla digits. |
| `@findspace/ui/error-summary` | "3 things need fixing" at the top of a form, with a link to each field; takes focus on submit. |
| `@findspace/ui/notice` | An inline message (info, success, warning, danger), optionally read out. |
| `@findspace/ui/dialog` | `Dialog`, `DialogTrigger`, `DialogClose`, `DialogContent`: a bottom sheet on phones, centred from 640 px. |
| `@findspace/ui/menu-popover` | `MenuPopover` with `MenuAction`, `MenuLink`, `MenuSeparator`: a small menu under a button. |
| `@findspace/ui/toast` | `Toaster` (mounted once in the root layout), `toast()` and `toast.success()`. For things that happened; errors that need action stay inline. The toast library (Sonner, in `toaster-view.tsx`) loads when the browser is idle or at the first toast; toasts sent before then are queued and shown. |
| `@findspace/ui/text-divider` | A line with a word in it ("or"). |

The visual source of truth is still the landing prototype (`prototype/v4-blend.html`) and `docs/design/DESIGN_DIRECTION.md`.

**Rules** (from `.claude/skills/findspace-design`):
- Components use tokens only. No literal hex values. Animate only `opacity` and `transform`.
- Components take strings as props, so text never lives here. Strings come from `packages/i18n`.
- A component taken from a third party becomes reviewed source here and is listed in `THIRD_PARTY_NOTICES.md`.
