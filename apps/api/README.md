# apps/api: NestJS modular monolith

One deployable REST API (`/v1`, OpenAPI 3.1) plus a Socket.IO gateway. Each folder in `src/modules/` is one module with a
strict boundary (see `docs/ARCHITECTURE.md`).

```
src/
  main.ts               bootstrap (to add)
  common/               guards, interceptors, problem+json errors, idempotency, pagination
  database/             Drizzle schema, migrations, seed (synthetic data only)
  modules/<name>/       one folder per module, each with its own README
```

Rules every module follows:
- Talk to another module only through its exported service interface or a domain event. Never import its internals or query its tables.
- Every POST that creates or changes state requires an `Idempotency-Key`.
- Writes carry `expectedVersion`; a stale write returns `409 VERSION_CONFLICT`.
- Events go through the transactional outbox table, in the same transaction as the change.
- Public responses use explicit DTO allowlists from `packages/contracts`. Search reads only the public projection.
- Errors are RFC 9457 `application/problem+json` with a stable `code`.

**Status:** not scaffolded. Order: identity, geo, inventory, availability, discovery, messaging.
