# packages/i18n

Messages and formatters for `bn` (default) and `en`.

| Export | What |
|---|---|
| `@findspace/i18n/messages/bn`, `/en` | Message catalogues. Both files must have the same keys; the web app types its dictionary from `en.json`. |
| `messages/site.bn`, `/site.en` | Strings for every page other than search and the landing (listing, list flow, sign-in, safety, about, help, not-found). |
| `messages/landing.bn`, `/landing.en` | Landing page only; loaded by `getLandingDictionary()`. `*word*` marks the accent word in a headline. |
| `messages/error.bn`, `/error.en` | Error-boundary text, imported by the client error view. |
| `messages/assistant.bn`, `/assistant.en` | The assistant: loaded in the browser when it opens. The model reads the same facts from `apps/api/modules/ai/facts.py`. |
| `@findspace/i18n/locales` | `locales`, `defaultLocale`, `isLocale`. |
| `@findspace/i18n/format` | `formatTaka` (৳ with lakh grouping and Bangla digits in `bn`), `formatNumber`, `formatAgo` ("৬ ঘণ্টা আগে"), `formatShortDate` (Asia/Dhaka), `fill` (fills `{placeholders}`). |

Run `pnpm --filter @findspace/i18n test`.

**Rules:**
- Bangla strings run 20–40% longer than English, so test layouts with Bangla first.
- Never split Bangla text by character; split by grapheme cluster or by word.
- Numbers inside messages go through `formatNumber`, so `bn` shows Bangla digits.
