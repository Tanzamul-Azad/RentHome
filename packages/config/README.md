# packages/config

Shared tooling config, so every app and package lints and compiles the same way.

| Path | What |
|---|---|
| `tsconfig/base.json` | Strict TypeScript base. Apps extend it (`"extends": "@renthome/config/tsconfig/base.json"`). |
| `eslint/` | *(to add with the first app)* ESLint flat config: base, Next.js, NestJS. |

Rule: an app never loosens `strict`. If a rule blocks you, fix the code or write an ADR.
