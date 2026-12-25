# Pages plan: what is left to build, and the details that make it work

Written 11 Dec 2026. This is the index for every page that is not built yet, and for the shared details (buttons, forms, pagination, back and forth, retry) that the built pages still need. Each page still gets its own note in `docs/design/pages/` before it is built (see `docs/SKILLS.md`); this file decides *what* and *in what order*, the page note decides the exact layout.

Sources: `MASTER_PLAN.md` §3, §6.4, §9–§15; `REQUIREMENTS.md`; `DESIGN_DIRECTION.md`; `RESOURCES.md`; the design skill (`.claude/skills/rent-a-home-design/`). Where they disagree, the master plan wins, except the default language (English, ADR 0006).

**Contents**

1. Where we are
2. System analysis and design (actors, use cases, page map, data)
3. Shared components to build first
4. Interaction rules: buttons, forms, pagination, back and forth, loading, retry, offline
5. Fixes for the pages already built
6. New pages, one by one
7. Icons
8. Libraries
9. Build order and definition of done
10. Decisions needed from the founder

---

## 1. Where we are

| Page | Route | State today | What is missing |
|---|---|---|---|
| Landing | `/[lang]` | Search, phone tabs, first-screen language switch | Verify live media on a mid-range phone |
| Search results | `/[lang]/search` | Sample listings, paging, save, alerts, date, audience, cost and map recovery | Live inventory, distance and tenant-type filters, area aliases |
| Listing detail | `/[lang]/listing/[id]` | Return to results, save, full-screen viewer, share, approximate area and report link | Rented and hidden states, live contact and photo deep links |
| Saved and compare | `/[lang]/me/saved` and `/compare` under it | Two-column comparison and mock account shortlist | Cross-device sync and live availability |
| List your place | `/[lang]/list` → `place` → `cost` → `review` → `done` | Three screens group rules, facilities, costs, local photos, authority and contact preferences with draft resume | Upload, owner verification, staff assistance, sync and submission |
| Sign in | `/[lang]/signin` | Demo verification, profile, preferences and in-place demo terms | Live providers, recovery and approved policy text |
| About, How we check, Help | `/about`, `/safety`, `/help` | Sample process and a listing-specific demo report | Case management and agreed service commitments |
| Not found, error | `not-found.tsx`, `error.tsx` | Retry, offline hint, home and a reference when supplied | Live support process |

Still to build are the legal pages, area pages, unavailable listing, one-tap owner action, standalone reporting and recovery, the remaining renter pages (messages, alerts, notifications, settings), every lister workspace page (dashboard, unit detail, enquiries, authority), the QR board and share card, and the staff console.

---

## 2. System analysis and design

### 2.1 Actors

| Actor | Who | Signed in? | Main goal |
|---|---|---|---|
| Visitor | Anyone, often from a Facebook group or a To-Let QR | No | See real, current places and the full monthly cost |
| Renter | Student or young worker | Yes (phone OTP) | Shortlist, ask the owner, move in without being cheated |
| Lister | Owner, caretaker or mess manager | Yes | Fill the seat with few junk calls; confirm "still vacant" in one tap |
| Owner (consenting) | The real owner when a representative lists | No account needed | Approve a representative by a code sent to their phone |
| Staff reviewer | Our team | Yes, with 2FA, separate console | Check evidence, approve or ask for missing items, handle reports |
| System | Scheduler, SMS, workers | n/a | Send reconfirm reminders, hide stale listings, deliver messages |

One identity can hold both the renter and the lister workspace (master plan §3.3 item 2).

### 2.2 Core use cases

| # | Use case | Actor | Pages | Ends when |
|---|---|---|---|---|
| UC1 | Find a place | Visitor, renter | Landing → search → listing | A listing is saved or contacted |
| UC2 | Judge a listing | Visitor, renter | Listing detail | Cost, freshness and checks are understood |
| UC3 | Contact the lister | Renter | Listing → sign-in (if needed) → enquiry → thread | First message is delivered, or number revealed |
| UC4 | Save and come back | Renter | Card heart → Saved | Saved list shows current status of each place |
| UC5 | Get told about new matches | Renter | Search → "Alert me" → Alerts | Alert is on; new match arrives in notifications |
| UC6 | List a place | Lister | Intro → wizard (8 steps) → review → submitted | Listing is in review with a clear checklist |
| UC7 | Prove the right to list | Lister, owner | Wizard authority step → owner code page | Grant is recorded |
| UC8 | Keep it current | Lister | SMS link → one-tap page, or dashboard | Status is "still vacant" or "rented" |
| UC9 | Answer enquiries | Lister | Enquiries → thread | Reply sent |
| UC10 | Report a problem | Anyone | Listing or thread → report form | A case number is shown |
| UC11 | Review a listing | Staff | Console queue → review view | Approved, rejected or changes requested, with a reason code |
| UC12 | Manage my data | Renter, lister | Settings | Language, notifications, export or delete done |

Each page in §6 lists the use cases it serves, its main flow and its other flows.

### 2.3 Page map

```
Public
  /[lang]                         Landing
  /[lang]/search                  Results (list ⇄ map)
  /[lang]/listing/[id]            Listing detail  (+ /photos/[n] viewer, + unavailable variant)
  /[lang]/rent/[area]/[category]  Area pages (SEO)
  /[lang]/about · safety · help   Built
  /[lang]/report                  Report a problem
  /[lang]/terms · privacy · cookies
  /[lang]/a/[token]               One-tap owner action (from SMS)
  /[lang]/consent/[token]         Owner approves a representative

Auth
  /[lang]/signin                  Phone → code → (first time) name and role
  /[lang]/signin/help             Lost phone, changed number (recovery)

Renter workspace  /[lang]/me/…
  saved · saved/compare · messages · messages/[threadId] · alerts · notifications · settings

Lister workspace  /[lang]/host/…
  (dashboard) · new (wizard) · units/[id] · units/[id]/edit · units/[id]/board (QR) · enquiries · verification

Staff console (separate app, own domain; see §6.6)
```

Route groups: `(site)` for public pages (exists), `(auth)` for sign-in, `(me)` and `(host)` for the workspaces. Each workspace group gets its own layout: a side rail from 1024 px wide, the bottom tab bar below it.

### 2.4 Data each page needs

Endpoints are from master plan §9. Until the Django API exists, each page reads fixtures from `packages/contracts/src/fixtures` through one data module per feature, so swapping to the API touches one file per feature.

| Page | Reads | Writes |
|---|---|---|
| Results | `GET /v1/search` (cursor) | `POST /v1/me/saved`, `POST /v1/me/alerts` |
| Listing | `GET /v1/listings/{code}` | save, `POST /v1/units/{id}/phone-reveal`, `POST /v1/enquiries`, `POST /v1/reports` |
| Sign-in | — | `POST /v1/auth/otp/request`, `POST /v1/auth/otp/verify` |
| Messages | conversations, messages (cursor) | `POST /v1/conversations/{id}/messages` with `client_msg_id` |
| Wizard | draft unit | `POST /v1/units`, `POST /v1/units/{id}/versions`, `POST /v1/units/{id}/submit`, `POST /v1/grants` |
| One-tap | `GET /v1/a/{signedToken}` | confirm or rented (one tap, then done) |
| Dashboard, unit | my units | `POST /v1/units/{id}/availability` |

Every state-changing POST sends an `Idempotency-Key`; every edit sends `expectedVersion` and handles `409 VERSION_CONFLICT` (§4.7).

### 2.5 State machines the UI must show

- **Listing** (master plan §6.4): Draft → In review → Changes requested / Rejected / Approved (Available, Stale-hidden, Rented, Unavailable) → Suspended. Every state has one label, one colour token and one sentence of "what happens next" in bn and en. The lister dashboard, unit detail and the one-tap page all use this one mapping (`features/units/status.ts`).
- **Message**: queued (offline) → sending → sent → delivered → read (read receipts can be turned off) → failed (tap to retry).
- **Sign-in**: phone → code sent (timer) → verifying → signed in, or wrong code (attempts left) / expired / too many tries (wait time).
- **Upload** (per photo): picked → compressing → uploading (percent) → checking → ready, or failed (retry) / rejected (reason).

---

## 3. Shared components to build first

These live in `packages/ui` so every page uses the same ones. Today the same button classes are copied as strings in at least four files (`contact-panel.tsx`, `list-steps.tsx`, `signin-form.tsx`, `error-view.tsx`), and form fields exist only inside the list flow. Base the interactive ones on shadcn/ui (Radix underneath) as `RESOURCES.md` decided; each lands as reviewed source.

Every component ships with: default, hover, focus-visible, pressed, disabled, loading and error states where they apply; bn and en labels; 44 px minimum touch target; no colour-only meaning.

### 3.1 Actions

| Component | Variants | Details |
|---|---|---|
| `Button` | primary (navy), secondary (outline), quiet (text), danger (maroon outline, for delete and report), on-dark (for midnight bands) · sizes md 44 px, lg 48 px · full-width option on phone | `loading` keeps the width, shows a small spinner and the verb in progress ("Sending…"), sets `aria-busy`, ignores repeat taps. Pressed state is `scale(0.98)` (transform only). Icon left or right, 20 px, 8 px gap. Never `disabled` to show a form is invalid (see §4.2). |
| `ButtonLink` | same look, renders `next/link` | For navigation. Carries `transitionTypes` (`nav-forward`, `nav-back`). |
| `IconButton` | ghost, outline | Always has an `aria-label` in both languages; tooltip on hover on wide screens. Used for save, share, close, more. |
| `SaveButton` | heart, toggles | Optimistic: fills at once, rolls back with a toast on failure. When signed out it opens the sign-in sheet and saves after sign-in (`next` carries the intent). |
| `ShareButton` | — | Uses `navigator.share` on phones; on desktop opens a small menu: copy link, WhatsApp, Facebook. Copy shows "Link copied" inline for 2 s. |

### 3.2 Form parts

| Component | Details |
|---|---|
| `Field` | Label above, hint below, error replaces the hint. Error has an icon *and* text, and screen readers hear "Error:" first. Optional fields say "optional"; required ones are not starred (most fields are required). Wires `aria-describedby` and `aria-invalid`. |
| `TextInput`, `Textarea` | 16 px text (no iOS zoom), 48 px tall, correct `autocomplete`, `inputMode`, `enterKeyHint`. Textarea shows a counter only past 80% of the limit. |
| `PhoneInput` | Fixed `+880` prefix shown, typed as `01X XXXX XXXX` with spaces added as you type, Bangla digits accepted, paste of `+8801…` cleaned. Uses the existing `normalisePhone`. |
| `AmountInput` | `৳` prefix, digits in either script, live lakh-grouped preview under the field ("৫,৫০০ a month"), an explicit "I don't know yet" checkbox instead of "empty means unknown". |
| `OtpInput` | One input of 6 digits styled as 6 boxes (not 6 inputs), `autocomplete="one-time-code"` so Android and iOS fill it from the SMS, paste of the whole code, auto-submit on the 6th digit. |
| `ChoiceCards` | Radio group drawn as cards with an icon (type of place, who can rent). Arrow keys move, Space selects. |
| `ChipToggle` | Multi-select chips for facilities. |
| `Stepper` | Number with − and + (floor, months of advance). |
| `Select` | Native `<select>` on phone (better on Android), custom listbox from 1024 px. |
| `DatePicker` | "Move-in from": quick chips (Now, 1st of next month, Pick a date) and a native date input; never a heavy calendar widget. |
| `PhotoUploader` | Grid of tiles: add, reorder by drag (and by "Move left/right" buttons for keyboard), set cover, delete with undo. Each tile shows its own progress and retry (§4.7). Tips panel: daylight, whole room, no people, no edits. |
| `ErrorSummary` | Shown at the top of a form when more than one field fails on submit: "2 things need fixing", each a link that focuses its field. `role="alert"` once, not on every keystroke. |
| `AutosaveStatus` | "Saved", "Saving…", "Not saved: offline, will retry" next to the step title. |

### 3.3 Overlays and feedback

| Component | Details |
|---|---|
| `Dialog` | Centred on wide screens, focus trapped, Escape closes, returns focus to the opener. For confirmations ("Mark as rented?"). |
| `Sheet` | Bottom sheet on phone, side panel on wide screens. Drag handle, swipe down to close, Android back button closes it first (§4.4). Used for filters (exists as `filter-sheet.tsx`, move it here), sign-in prompt, report. |
| `Menu` | Exists in `features/search/menu.tsx`; move to `packages/ui`. |
| `Toast` | Bottom on phone (above the tab bar), bottom-left on wide screens. For results of an action that is not on screen ("Saved", "Removed · Undo"). Never for errors the user must act on; those stay inline. 5 s, pauses on hover and focus, `role="status"`. |
| `Banner` | Top of the page content: offline, sample data, "Your listing needs 2 items", sign-in expired. Dismissable when it is information, not when it is blocking. |
| `InlineAlert` | Inside a card or form: tone info, warning, danger, success. |

### 3.4 Content and status

| Component | Details |
|---|---|
| `StatusPill` | The listing state mapping of §2.5. Dot + text, never colour alone. |
| `EvidenceChip`, `FreshChip` | Exist in `packages/ui`. Add a "what this check means" popover on tap. |
| `CostCard` | Exists inside `contact-panel.tsx`; make it a shared component used by the listing, the wizard preview and the QR board. |
| `Timeline` | Vertical list of dated events (unit history, case history). |
| `EmptyState` | One sentence, one action, and a scene (`PersonHero`) where the whole page is empty. Each empty state says what the page will show and how to fill it. |
| `Skeleton` | Exists. Add `CardSkeleton`, `ThreadSkeleton`, `TableSkeleton` that match the real layout so nothing jumps (CLS). |
| `Avatar` | Initials on a tint when there is no photo; never a stock face. |
| `CountBadge` | On tab bar icons (unread messages). Caps at "9+". |
| `BackBar` | Phone only, on pages below the top level: chevron, page title, optional action. §4.4 says where it goes. |
| `Pagination` | Two forms: `ShowMore` (lists) and `PageLinks` (SEO area pages, staff tables). §4.3. |

---

## 4. Interaction rules

### 4.1 Buttons

- One primary button per screen area. A page may have two actions in its hero at most (design skill).
- Labels are verb + object: "Message the owner", "Save this place", "Send code", "Mark as rented". No "Submit", "OK", "Click here".
- The primary action sits where the thumb is: full width at the bottom of a form on phone; a sticky bottom bar on the listing page on phone (contact), above the tab bar and the iPhone home indicator (`env(safe-area-inset-bottom)`).
- Destructive actions are never primary-coloured, always confirmed in a `Dialog` that names the thing ("Delete the photo of the kitchen?") and, where possible, offer Undo instead of a confirm.
- While an action runs: the button shows loading, the rest of the form stays readable, and a second tap does nothing. If it takes more than 10 s, the button text changes to "Still working…".

### 4.2 Forms

- **Validate on submit first, then live.** No red text while someone is still typing their first try. After a failed submit, each field re-checks as it changes and the error clears as soon as it is fixed (the list flow already clears; extend everywhere).
- **Submit stays enabled.** Pressing it on an incomplete form shows the `ErrorSummary` and focuses the first problem. A disabled button gives no reason (the review step disables it today; change that).
- **Keep what people typed.** On any error (validation, network, server) the input stays. Drafts save locally on every change and to the server when signed in.
- **Bangla digits everywhere** in number fields; stored as Latin digits; shown in the page language.
- **Unknown is a real answer.** Money fields have "I don't know yet"; the listing then shows "unknown" (trust rule), never hides the row.
- **Server rules are the same as client rules.** Use the Zod schemas in `packages/contracts` on both sides; server errors come back as problem+json with a field path and a stable code, and the form shows them on the right field.
- **React 19 actions**: `useActionState` for the result and `useFormStatus` for the pending state, so forms also work before the JavaScript loads. No form library needed for our sizes; this keeps JS small.
- **After success, move on and replace history** (`router.replace`) so Back does not resubmit or show a stale form.
- **Long forms are steps** of 1 to 4 questions; each step has its own URL so Back and refresh work.

### 4.3 Pagination

| Where | Pattern | Details |
|---|---|---|
| Search results, saved, notifications, enquiries | `ShowMore` | 20 at a time. Under the list: "Showing 20 of 64" and a "Show 20 more" button. The cursor comes from the API (§9: cursor-based). The URL keeps `?shown=40` so a refresh, a shared link or Back returns the same 40 (server renders them). New cards get focus moved to the first new one for keyboard users, and an `aria-live` note says "20 more places shown". No infinite scroll: the footer must stay reachable and people need a stopping point. |
| Area pages (SEO) | `PageLinks` | Real links `?page=2`, crawlable, with "Previous / 1 2 3 … 9 / Next", the current page marked with `aria-current="page"`, canonical and `rel` hints set. |
| Message thread | Load older on scroll up | Keeps the scroll position when older messages arrive; a "New messages" pill jumps to the bottom. |
| Staff tables | `PageLinks` + page size (25/50/100) | Keyboard: `j`/`k` move, `Enter` opens. |
| End of list | — | "That's every place that matches" with a link to widen the search or turn on an alert. |

### 4.4 Back and forth

- **Everything has a URL.** Filters, sort, `shown`, the open photo, wizard steps and the open thread are in the URL, so Back, refresh and sharing all work.
- **Overlays that show content get a URL; overlays that ask something do not.** The photo viewer uses a Next intercepting route (`/listing/[id]/photos/[n]`): Back closes it, a shared link opens the photo page. Filter sheets and confirm dialogs do not add history, but the Android back button and Escape close them before leaving the page.
- **Listing → back to results.** Cards carry their search filters and “shown” count into the listing URL. “Back to results” uses the previous history entry when the browser exposes a matching URL, restoring scroll. In a new tab it links to those same results. A listing opened without search context links to its area.
- **Wizard.** Each step has its own URL. Browser Back = previous step, never lost data (autosave). From the review step, "Edit" opens the step with `?return=review`, and its "Next" goes straight back to review.
- **Sign-in round trip.** Any protected action sends people to `/signin?next=…` (only same-site, same-language paths, as today) and, after success, `router.replace(next)` plus finishing the action they started (save, message).
- **Phone chrome.** Top-level pages (Home, Search, Saved, Messages, Account) show the tab bar. Deeper pages (listing, thread, wizard, settings sub-pages) show the `BackBar` and hide the tab bar so the sticky actions have room.
- **Transitions.** `nav-forward` slides in from the right, `nav-back` from the left (already wired with `transitionTypes`); off under reduced motion.
- **Leaving with unsent text.** Only the message composer and the report form warn ("Discard this message?"), because they hold free text that is not autosaved.

### 4.5 Loading

- Skeletons that match the final layout for anything over 300 ms; nothing for faster loads (no flash).
- Buttons show their own loading; the page does not freeze.
- Images: fixed aspect ratio boxes, blur placeholder, lazy below the fold.
- Streaming: each page's slow part (map, similar listings, history) sits in its own Suspense boundary so the rest shows first.

### 4.6 Offline

- A `Banner` "You're offline. Showing what was saved on this phone." appears on the `offline` event and leaves on `online`.
- The service worker keeps the app shell, the last results and the last opened listings (master plan §15).
- Drafts (wizard) and the chat outbox are stored in IndexedDB and sent when back online.

### 4.7 Retry and errors

Every failure maps to one row here, with one bn and en message each in `packages/i18n` (`error.*.json`).

| Failure | What people see | Retry |
|---|---|---|
| Offline | Offline banner; actions queue where they safely can (message, draft); others say "Needs internet" | Automatic on `online` |
| Timeout or 5xx on a read | Inline "Couldn't load this. Try again" in the failed section only (map fails → list still shows) | Button, plus 3 automatic tries with backoff (1 s, 2 s, 4 s) for reads |
| 5xx on a write | Inline at the button: "Not saved. Your answers are kept." | Button; the same `Idempotency-Key` is reused so a retry can never double-post |
| 409 version conflict | "This listing changed while you were editing" with the changes listed and "Keep mine / Use the new one" | Manual |
| 404 listing | The unavailable-listing page with similar places (§6.1.3), not a bare 404 | — |
| 410 expired link (one-tap, consent) | "This link has expired. We sent a new one to 01X…" or "Sign in to update it" | Request a new link |
| 422 invalid input | On the field (§4.2) | Fix and resubmit |
| 429 too many tries | "Too many tries. Try again in 2 minutes." with a live countdown | Button enables when the timer ends |
| 401 session ended | Sheet: "Please sign in again", then the action continues | After sign-in |
| Upload failed | That tile shows "Failed · Retry"; other tiles go on | Per tile; resumable for big files later |
| Message failed | Bubble shows "Not sent · Tap to retry" | Tap; auto on reconnect |

The page-level `ErrorView` (exists) gains: an offline variant, a "Go to home" second action, a short error reference ("Ref 7K2Q") people can give support, and focus moved to its heading.

---

## 5. Fixes for the pages already built

| Page | Fixes |
|---|---|
| All | Replace copied button classes with `Button`; move list-flow fields to the shared `Field` set; add the `BackBar` on deeper pages on phone. |
| Landing | Tab bar on phone (as on other pages); language switch reachable in the first screen on phone. |
| Search | Done (11 Dec 2026): `ShowMore` pagination with `?shown=`; save hearts; "Alert me about new places like these"; one-line "why it matches" on cards (master plan §10.4); "Show them" for places with unknown costs (§10.1); a tinted header band while cards stay calm. |
| Listing | Back to results (§4.4); save and share in the gallery corner; photo viewer route; report link at the end ("Something wrong with this listing?"); "Never pay advance before visiting" note beside contact (§14.5); similar places at the end; unavailable variant. |
| Sign in | Code step (`OtpInput`), 60 s resend timer, "Change number", attempts left, 429 countdown, first-time name step, Cloudflare Turnstile before sending (master plan §13.1). |
| List flow | Grow to 8 steps (§6.4.2); `AutosaveStatus`; `ErrorSummary`; "I don't know yet" on money fields; review "Edit" returns to review; submit enabled with the summary instead of disabled; `done` page shows the review timeline ("We check within 2 working days" only once ops agree on a time). |
| Help | Real report form instead of a link to search. |
| Error view | §4.7 additions. |

---

## 6. New pages, one by one

Each block: job, users, route, use cases, flow (main and other), sections, components, states, small details, phone, visual. The visual line follows the never-dull rule for public pages (blends, Dhaka drawings, photos) and the calm rule for workspace pages (tinted cards, status colours, illustrated empty states, no gradients on app surfaces).

### 6.1 Public

#### 6.1.1 Area pages, `/[lang]/rent/[area]/[category]`

- **Job:** rank on Google for "seat in Rampura" and land people on a useful list. **Users:** visitors from search engines and shared links. **UC1.**
- **Flow:** land → read the area summary → scan listings → open one, or widen to full search with the same filters.
- **Sections:** hero with the area name and a real photo or Dhaka drawing; "What a seat costs here" as a range from *our current listings only* (shown only when there are at least 5; otherwise hidden, never invented); listings (`PageLinks`); "Getting around" (landmarks, universities); nearby areas; FAQ for the area.
- **Components:** `PageHero`, `ListingCard`, `PageLinks`, chips for categories, `CtaBand` ("List a place in Rampura").
- **States:** no listings yet → "No vacant seats in Rampura right now" + alert sign-up + nearby areas.
- **Details:** `hreflang` bn/en, canonical, `schema.org` `ItemList`, sitemap per area, Bangla and Banglish area names in the copy (master plan §10.2).
- **Visual:** area-coloured blend hero, small map outline of the area (approximate, no pins).

#### 6.1.2 Report a problem, `/[lang]/report?listing=…`

- **Job:** let anyone flag a fake listing, scam or harassment in under a minute. **UC10.**
- **Flow:** choose a reason (cards) → short details (optional text, optional screenshot) → contact phone (pre-filled if signed in, optional if not) → send → case number and what happens next. Other: listing already hidden → say so and still accept; offline → keep the text, send later.
- **Components:** `ChoiceCards`, `Textarea`, `PhotoUploader` (1 image), `PhoneInput`, `Button`, `Timeline` for next steps.
- **Details:** never asks for NID; says who sees the report; rate-limited (429 copy); "If you are in danger now, call 999" line for harassment.
- **Visual:** calm, a maroon band header like the Help report section.

#### 6.1.3 Unavailable listing (variant of the listing route)

- **Job:** turn a dead link into the next good option. **UC1.**
- **Flow:** shown when a listing is rented, hidden or expired: "This seat in Rampura was rented on 3 Dec" → 3–6 similar places → "Alert me".
- **Details:** HTTP 200 with `noindex` after a grace period (master plan §10.5); never shows the old phone or photos beyond the cover.

#### 6.1.4 Terms, Privacy, Cookies, `/[lang]/terms` · `privacy` · `cookies`

- **Job:** clear, readable legal pages. Text comes from counsel (master plan §20); we design the reading experience.
- **Sections:** summary box ("The short version") at the top, table of contents that stays on the left from 1024 px, numbered sections with anchor links, "Last updated" date, bn and en versions marked as which one governs.
- **Cookies:** the consent choice here mirrors the banner; essential-only is the default.
- **Visual:** plain header on the page's cool white, comfortable 70-character measure.

#### 6.1.5 One-tap owner action, `/[lang]/a/[token]`

- **Job:** the owner taps the SMS link and confirms in one tap, without signing in. **UC8, N6.**
- **Flow:** open link → "Is the seat in Banasree Block C still vacant?" with the cover photo → big "Yes, still vacant" and "No, it's rented" → done screen with the next reminder date. Other: expired (410) → new link sent; already answered → shows the answer and lets them change it; wrong person → "This isn't mine" reports it.
- **Details:** never logs the user in (master plan §11); works with no JavaScript (plain form POST); huge targets (≥ 56 px); Bangla first if the SMS was Bangla (the token carries the language).
- **Visual:** a To-Let tag in the header; a green check animation on success (once, off under reduced motion).

#### 6.1.6 Owner consent, `/[lang]/consent/[token]`

- **Job:** the real owner approves a caretaker or agent listing their place. **UC7.**
- **Flow:** see who asked and for which place (area and block, not the house number) → enter the code from SMS → approve or refuse → done. Refuse → the representative is told without the owner's details.
- **Components:** `OtpInput`, `Button`, `InlineAlert`.

### 6.2 Auth

#### 6.2.1 Sign in, code step (same route, step 2)

- **Flow:** phone → Turnstile (invisible where possible) → "We sent a 6-digit code to 01X XXXX X789" → `OtpInput` auto-fills from SMS → signed in → `next`. Other: wrong code ("2 tries left"), expired ("Send a new code"), 429 countdown, change number, SMS not arriving after 60 s → "Send again" and "Use WhatsApp" later.
- **Details:** the masked number is shown so people catch typos; the resend timer is live and accessible (`aria-live` every 15 s, not every second).

#### 6.2.2 First-time profile

- **Flow:** first name → "I'm looking for a place / I have a place to list / both" → done. Two questions only; everything else is asked when needed.

#### 6.2.3 Recovery, `/[lang]/signin/help`

- **Job:** lost phone or changed number. A short form that opens a support case; all sessions are revoked on recovery (master plan §13.1).

### 6.3 Renter workspace, `/[lang]/me/…`

Shared layout: side rail from 1024 px (Saved, Messages, Alerts, Notifications, Settings), bottom tab bar below that with an unread count on Messages.

#### 6.3.1 Saved, `/me/saved`

- **Job:** compare a shortlist and see what changed. **UC4.**
- [The saved places prototype](pages/saved.md) supports two places side by side on phones and wide screens. Price history and rented dates need real inventory events.
- **Sections:** list of saved places, each with its current status first: "Still vacant · confirmed 6 h ago", "Rented on 3 Dec" (greyed, with "See similar"), "Price changed from ৳5,500 to ৳6,000". Sort by recently saved, lowest total, freshest. Compare mode on wide screens (2–3 side by side: total, move-in cash, checks, facilities).
- **States:** empty → drawing + "Tap the heart on any place to keep it here" + Find a place; signed out → sign-in prompt; some unavailable → grouped at the end.
- **Details:** remove with Undo toast; `ShowMore` after 20.

#### 6.3.2 Messages, `/me/messages` and `/me/messages/[threadId]`

- **Job:** talk to listers safely. **UC3.**
- **Inbox:** each row shows the place photo, area, lister first name, last message, time, unread dot. Wide screens: inbox and thread side by side.
- **Thread:** place card pinned at the top (cost, freshness, link); suggested first questions for a new thread ("Is the seat open from 1 Jan?", "Are meals included?", master plan §14.4); composer with send on Enter (desktop) and a send button (phone); image attach (images only at MVP).
- **Safety:** scam shield banner when a message mentions advance payment before a visit (N7); block and report in the thread menu, effective at once.
- **States:** message states of §2.5; lister has not replied in 24 h → gentle note with "Show number" if the lister allows it; thread for a rented place → banner "This place is rented" and similar places.
- **Details:** `client_msg_id` for retries; date separators ("Today", "Yesterday", "3 Dec"); keyboard does not cover the composer on Android (`visualViewport`); read receipts follow the privacy setting.

#### 6.3.3 Alerts and saved searches, `/me/alerts`

- **Job:** be told about new matches instead of checking every day. **UC5.**
- **Sections:** each alert as a sentence ("Seats in Rampura up to ৳6,000, women only"), how it reaches you (in-app, email, push), how often (as it happens / daily), pause, delete. "Edit" opens the search with those filters.
- **States:** none yet → explain and link to search; push blocked in the browser → how to allow it.

#### 6.3.4 Notifications, `/me/notifications`

- Grouped by day, each with an icon, one line and a link (new match, reply, listing rented, check passed). Mark all read. `ShowMore`.

#### 6.3.5 Settings, `/me/settings`

- **Sections:** profile (name, phone with change flow), language, notifications (per type and channel, quiet hours), privacy (read receipts, who can see my profile), data (download my data, delete my account with a 2-step confirm), sign out of all devices.
- **Details:** each setting saves on change with an inline "Saved"; no global Save button.

### 6.4 Lister workspace, `/[lang]/host/…`

Shared layout like the renter workspace, with: Units, Enquiries, Verification, Settings. A switch in the account menu moves between "Looking" and "Hosting".

#### 6.4.1 Units dashboard, `/host`

- **Job:** see every unit's state and do the next thing in one tap. **UC8, UC9.**
- **Sections:** a "Needs you" strip at the top (reconfirm due, changes requested, unanswered enquiries); unit cards with photo, `StatusPill`, "Last confirmed 2 days ago · next reminder Fri", enquiries count, and one-tap "Still vacant" / "Rented"; filter tabs: All, Live, In review, Hidden, Rented, Drafts.
- **States:** no units → "List your first place" with the intro's SMS illustration; all good → "Nothing needs you today".
- **Details:** confirm actions are optimistic with Undo; a stale unit explains why it is hidden and how to bring it back.

#### 6.4.2 Add-unit wizard, `/host/new/[step]` (grows from today's `/list` flow)

Eight short steps (master plan §14.4), each its own URL, autosaved:

| # | Step | Questions | Notes |
|---|---|---|---|
| 1 | Type | Seat, room, flat, mess | `ChoiceCards` with icons |
| 2 | Place | Area, block, floor of floors | Exact address asked here but marked "Only staff see this"; map shows the area circle only |
| 3 | Who can live here | Women, men, any; students, workers, family; rules (smoking, guests, curfew) | Tenant type is the top filter (master plan §3.4) |
| 4 | Facilities | Gas type, power backup, water, lift, meals, security, parking, rooftop, waterlogging | `ChipToggle`, custom Dhaka icons |
| 5 | Cost | Rent, service charge, utilities estimate, gas, advance months, meals cost | `AmountInput` with "I don't know yet"; live `CostCard` preview of monthly total and move-in cash |
| 6 | Photos | 4 to 15 photos, cover | `PhotoUploader`; real photos only, the rule is stated plainly |
| 7 | Your right to list | "I own it" (self-declaration) or "I list for the owner" (owner phone → consent SMS) | Explains why we ask and who sees it |
| 8 | Contact and availability | Available from, show my number (yes/no), WhatsApp, best time to call | Phone reveal is opt-in per unit |
| — | Review | Everything as renters will see it ("Preview as renter"), plus a checklist of what review needs | Submit with `Idempotency-Key`; then the submitted page with a `Timeline` |

- **Details:** progress shows "Step 5 of 8 · Cost" and the step names on wide screens; "Save and finish later" is always visible; a signed-out draft moves to the account after sign-in; field staff "assisted mode" adds a "Listing for someone else" banner and the owner's consent path (later).

#### 6.4.3 Unit detail, `/host/units/[id]`

- **Sections:** status and the next step at the top; one-tap confirm or rented; preview card; `Timeline` (submitted, approved, confirmed, enquiries); evidence on file (names and dates only); actions: edit (material edits go back to review, and the page says so before saving), pause, mark rented, delete; QR board and share card.
- **States:** changes requested → the list of items with a button to each; rejected → reason code in plain words and "Appeal".

#### 6.4.4 QR To-Let board, `/host/units/[id]/board`

- Preview of the A4 and A3 sign in Bangla (and English option), with area, type, total monthly, the QR to the listing and accurate wording ("Checked by bharaghor on 7 Dec"). Download PDF, print tips. The PDF is generated on the server (Django) so phones don't need a PDF library.

#### 6.4.5 Enquiries, `/host/enquiries`

- The same thread UI as renter messages, grouped by unit, with quick replies ("Yes, still vacant", "Come on Friday 5 pm"). A response-time note, measured, never self-declared (N12).

#### 6.4.6 Verification, `/host/verification`

- What we have checked about the lister (phone, authority per unit), what is pending, and what each check means. Upload of documents goes to the private evidence bucket; the page never shows the document image back, only "Received 7 Dec".

### 6.5 Share card (no page; an image)

- An Open Graph image per listing (Next `ImageResponse`): photo, area, total monthly, "Confirmed 6 h ago", QR. Used when the link is shared on Facebook or WhatsApp (N8).

### 6.6 Staff console (separate app)

- Starts as a customised Django Admin (ADR 0005) for the pilot: review queue, split view (submitted facts ↔ evidence), reason codes, request missing items, audit log, reports and cases.
- A dedicated `apps/admin` Next app comes only if Django Admin slows reviewers down; it then follows master plan §14.4 (keyboard shortcuts, SLA timer, AI pre-check panel). It never shares cookies with the public app.

---

## 7. Icons

Lucide stays the only UI set (1.5 stroke, 20 px, 16 px dense); Tabler only for a missing glyph at the same stroke. No emoji.

| Use | Lucide icons |
|---|---|
| Tab bar | `House`, `Search`, `Heart`, `MessageCircle`, `UserRound` |
| Actions | `Heart`, `Share2`, `Flag`, `Phone`, `MessageCircle`, `Pencil`, `Trash2`, `Undo2`, `Plus`, `X`, `ChevronLeft`, `ChevronRight`, `MoreHorizontal`, `Copy`, `Download`, `Printer`, `QrCode` |
| Status and feedback | `CircleCheck`, `Clock`, `CircleAlert`, `TriangleAlert`, `Info`, `WifiOff`, `RotateCw`, `Loader2` (spinner), `EyeOff`, `Lock` |
| Forms | `Camera`, `ImagePlus`, `GripVertical` (reorder), `Calendar`, `Minus` |
| Places and people | `MapPin` (area only, never a house pin), `Building2`, `BedSingle`, `DoorOpen`, `Users`, `GraduationCap`, `Briefcase` |

**Custom Dhaka set** (RESOURCES.md §3; drawn on the Lucide 24 px grid and stroke): gas line, gas cylinder, IPS, generator, water tank, lift, women only, men only, bachelor, family, mess meal, rickshaw distance, To-Let sign, freshness pulse, waterlogging, rooftop. Until they are drawn, `features/listing/feature-icons.ts` keeps the closest Lucide icon with a text label (never icon alone).

---

## 8. Libraries

Already in the repo: Next 16, React 19, Tailwind 4, `lucide-react`, `clsx`, `tailwind-merge`, `zod` (contracts), `maplibre-gl`, and `gsap`, `lenis`, `three` (landing only).

New libraries need the founder's yes before install (CLAUDE.md §5). Proposed, in the order we would need them:

| Need | Library | Why this one | When |
|---|---|---|---|
| Accessible dialog, sheet, popover, menu, tabs, checkbox, radio, switch, tooltip | shadcn/ui (Radix primitives) | Already "Adopt" in RESOURCES.md; copied in as source | Phase A |
| Toasts | `sonner` (via shadcn) | Small, accessible, stacks well on phone | Phase A |
| Bottom sheet with drag | `vaul` (via shadcn Drawer) | Swipe to close on phone; Radix dialog underneath. Not installed: sign-in's dialogs are Radix sheets and the search filter sheet is a native `<dialog>`; add it only if a sheet needs swipe-to-close | Phase A, page 2 |
| OTP field | `input-otp` (via shadcn) | One input with SMS autofill and paste | Phase A |
| Forms | none: React 19 actions + Zod | Smallest JS; works before hydration | Phase A |
| Server state, cache, retries | `@tanstack/react-query` | Planned in master plan §15; retries, optimistic save, pagination | Phase B |
| Offline shell, caches | `serwist` | Service worker for Next; planned offline support | Phase B |
| Local drafts and chat outbox | `idb-keyval` | Tiny IndexedDB wrapper | Phase B |
| Photo compression before upload | `browser-image-compression` | 2048 px client resize (master plan §12) | Phase B |
| Bot check on OTP | Cloudflare Turnstile script | Planned in master plan §13.1 | Phase B |
| Analytics and flags | `posthog-js` | Planned in master plan §15 | Phase B |
| Tests | `@playwright/test`, `@axe-core/playwright`, `vitest`, `@testing-library/react` | E2E, accessibility in CI, unit tests (MSW was used until the API existed; removed 14 Dec 2026) | Phase A (tests) |
| QR on screen | `qrcode` | Board preview; the PDF itself is server-side | Phase C |

Not adding: a date-picker library (native input is better on Android), a charting library before the performance page, Motion in the app until a gesture truly needs it (CSS and view transitions cover the rest).

---

## 9. Build order and definition of done

**Phase A (no backend needed, fixtures only)**
1. `packages/ui`: Button family, Field set, Dialog, Sheet, Menu, Toast, Banner, EmptyState, StatusPill, BackBar, ShowMore, PageLinks, skeletons. A `/[lang]/dev/ui` page lists them in both languages (removed before launch, or kept behind a flag).
2. Apply them to the built pages (§5), including search pagination and listing back-to-results.
3. Sign-in code step with a fake verify; wizard to 8 steps with local drafts.
4. Report form, unavailable listing, Terms/Privacy/Cookies shells (text from counsel later), area pages.
5. Playwright + axe in CI on every page at 390 and 1440.

**Phase B (with the Django API)**
6. Real auth, sessions, `next` handling.
7. Saved, messages and enquiries, notifications, settings.
8. Lister dashboard, unit detail, one-tap page, consent page.
9. Offline: service worker, drafts and chat outbox.

**Phase C**
10. Alerts and saved searches, QR board, share card, verification page, staff console in Django Admin.

**A page is done when:**
- its note in `docs/design/pages/` exists, with references per section;
- every state in its row is built: default, loading, empty, error, offline, unknown values;
- it is checked at 390, 768, 1024 and 1440, in bn and en;
- keyboard path works; axe has no serious findings; Lighthouse meets the budgets (LCP ≤ 2.5 s, JS ≤ 170 KB, CLS ≤ 0.1);
- Back, refresh and a shared link all land on the same state;
- every UI string is in `packages/i18n` in both languages;
- `docs/STATUS.md` is updated.

---

## 10. Decisions needed from the founder

1. Approve the Phase A libraries in §8 (shadcn/Radix, sonner, vaul, input-otp, Playwright, axe, Vitest, MSW).
2. Workspace URLs: `/me/…` for renters and `/host/…` for listers (proposed), or other names.
3. Review time promise on the submitted page ("We check within 2 working days"): only if ops can keep it.
4. Staff console: Django Admin for the pilot (proposed) or a dedicated app from the start.
5. Area-page cost ranges: show only with at least 5 current listings (proposed).
