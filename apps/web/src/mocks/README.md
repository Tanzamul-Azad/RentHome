# Mock API (development only)

Until the Django API exists, `src/lib/api.ts` answers from these MSW handlers when:

- the app runs with `next dev` and `NEXT_PUBLIC_API_URL` is not set, or
- `NEXT_PUBLIC_API_MOCKS=1` is set (the Playwright tests use this).

A production build without either never loads this folder. When an endpoint ships in the API, delete its handler here.

## Test values (synthetic)

All values live in `accounts.ts`.

| To try                                         | Enter                                                    |
| ---------------------------------------------- | -------------------------------------------------------- |
| Sign in as a new person (sign-up steps follow) | any valid number, e.g. `01812345678`, then code `123456` |
| Sign in as a returning person (no sign-up)     | `01711111111` or `returning@example.com`, code `123456`  |
| Email and password                             | `returning@example.com` / `bharaghor-test-only`          |
| Wrong code (tries left, then a 5-minute lock)  | any other 6 digits                                       |
| Expired code                                   | `000000`                                                 |
| "Too many requests" when sending a code        | `01700000000`                                            |
| Google or Facebook                             | the buttons sign in as a new person                      |

Session state is kept in this tab's `localStorage` (`mock.session`); clear it to sign out.

## Saved places and alerts (`handlers/me.ts`)

| Endpoint                           | Mock behaviour                                                                     |
| ---------------------------------- | ---------------------------------------------------------------------------------- |
| `GET /v1/me/saved`                 | `{ ids }`, newest first                                                            |
| `PUT` / `DELETE /v1/me/saved/{id}` | 204; kept per person in `mock.saved.<userId>`                                      |
| `GET /v1/me/alerts`                | `{ alerts }`                                                                       |
| `POST /v1/me/alerts`               | 201 with the alert; one alert per search (`query`), kept in `mock.alerts.<userId>` |

Every one answers 401 `NOT_SIGNED_IN` without a session. Shared helpers (`read`, `write`, `problem`) are in `store.ts`.

## Listing reports (`handlers/report.ts`)

`POST /api/v1/reports` validates a sample listing, a reason, an optional short note and an idempotency key. Reusing the key returns the same `DEMO-` reference. The handler stores no report content and creates no staff case. Without mocks the form explains that reporting is unavailable.
