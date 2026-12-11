# packages/contracts

The single source of truth for data shapes shared by web, admin, api and worker.

Planned contents:
- Zod schemas for every request and response (public DTOs are explicit allowlists).
- Enums: listing type (seat, room, mess, flat), states, reason codes, error `code` values (RFC 9457).
- The typed API client generated from the API's OpenAPI 3.1 document.

Rules:
- If a field is not in a public schema here, it must never appear in a public response. A contract test enforces this.
- Changing a schema is a breaking change unless it only adds optional fields. Note it in the PR.
