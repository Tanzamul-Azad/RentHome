# packages/ui: the design system

Design tokens and shared React components for `apps/web`.

| Export | What |
|---|---|
| `@renthome/ui/styles.css` | Tokens as a Tailwind 4 `@theme`: Option E colours (`ink`, `navy`, `accent`, `subtle`, `fresh-*` …), radius `xs`–`xl`, shadows, easing, keyframes, base styles, reduced-motion handling. Import it after `@import 'tailwindcss'`. |
| `@renthome/ui/cn` | Class merging (clsx + tailwind-merge). |
| `@renthome/ui/fresh-chip` | Freshness chip. It pulses three times, only for confirmations under 24 hours old. |
| `@renthome/ui/evidence-chip` | A named, dated check ("Owner permission · 7 Dec"). It is never a bare "Verified". |
| `@renthome/ui/skeleton` | Loading placeholder with shimmer. |
| `@renthome/ui/button` | `Button` (primary, secondary, quiet, danger, on-dark; a `loading` state that blocks double clicks) and `buttonStyles` for links that look like buttons. |
| `@renthome/ui/field` | `Field` and `FieldSet` (label, hint, error read out with the field), `TextInput`, `PasswordInput` (show/hide), `PhoneInput` (+88, Bangla digits, grouping), `normalisePhone`. |
| `@renthome/ui/choice` | `ChoiceCards` (radio cards), `ChoiceChips` (pill checkboxes or radios), `CheckRow` (consent checkbox). Native inputs, so keyboard and forms work without JavaScript. |
| `@renthome/ui/otp-input` | The 6-digit code box: one input drawn as boxes, SMS autofill, paste, Bangla digits. |
| `@renthome/ui/error-summary` | "3 things need fixing" at the top of a form, with a link to each field; takes focus on submit. |
| `@renthome/ui/notice` | An inline message (info, success, warning, danger), optionally read out. |
| `@renthome/ui/dialog` | `Dialog`, `DialogTrigger`, `DialogClose`, `DialogContent`: a bottom sheet on phones, centred from 640 px. |
| `@renthome/ui/menu-popover` | `MenuPopover` with `MenuAction`, `MenuLink`, `MenuSeparator`: a small menu under a button. |
| `@renthome/ui/toast` | `Toaster` (mounted once in the root layout), `toast()` and `toast.success()`. For things that happened; errors that need action stay inline. The toast library (Sonner, in `toaster-view.tsx`) loads when the browser is idle or at the first toast; toasts sent before then are queued and shown. |
| `@renthome/ui/text-divider` | A line with a word in it ("or"). |

The visual source of truth is still the landing prototype (`prototype/v4-blend.html`) and `docs/design/DESIGN_DIRECTION.md`.

**Rules** (from `.claude/skills/rent-a-home-design`):
- Components use tokens only. No literal hex values. Animate only `opacity` and `transform`.
- Components take strings as props, so text never lives here. Strings come from `packages/i18n`.
- A component taken from a third party becomes reviewed source here and is listed in `THIRD_PARTY_NOTICES.md`.
