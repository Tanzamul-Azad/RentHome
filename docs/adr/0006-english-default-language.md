# ADR 0006: English is the default language

Date: 11 Dec 2026 · Status: accepted · Founder decision

**Context:** The site was planned Bangla-first: `/` opened `/bn` and the design rules called Bangla the default. The founder wants English as the main language, with Bangla available to anyone who switches.

**Decision:**
- `/` redirects to `/en`, and `defaultLocale` in `packages/i18n` is `en`.
- Bangla stays a complete second language: every string still exists in bn and en, every page has the language switch, and Bangla typography rules (no splitting by letter, taller line-height, Bangla digits) still apply on `/bn`.

**Consequences:**
- Search engines and shared root links land on English pages; Bangla pages keep their own URLs and `hreflang` alternates.
- Copy is reviewed in English first; the Bangla strings still need a native review before launch.
