# packages/contracts

Data shapes for the frontend, kept in sync with the Django API.

Planned contents:
- Zod schemas for every request and response (public DTOs are explicit allowlists).
- Enums: listing type (seat, room, mess, flat), states, reason codes, error `code` values (RFC 9457).
- The TypeScript types and client generated from the Django API's OpenAPI 3.1 document (drf-spectacular).
- Sample data (fixtures) used by the web app until the API exists.

Rules:
- If a field is not in a public schema here, it must never appear in a public response. A contract test enforces this.
- Changing a schema is a breaking change unless it only adds optional fields. Note it in the PR.
