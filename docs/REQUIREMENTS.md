# Requirements

Condensed from `MASTER_PLAN.md` (§2, §3.3, §5.4, §13, §14) and the design skill. When this file and the plan disagree, the plan wins; fix this file.

## 1. Product

**bharaghor (Rent-a-Home):** verified, currently vacant seats, rooms and mess for students and young workers, across Dhaka (ADR 0015). Family flats come next, then apartment rent and sale.

**Promise:** what you see is real and current.

**Users:**
- Renters: students and job holders, mostly on mid-range Android phones.
- Owners and caretakers: list and confirm availability, often by SMS or WhatsApp.
- Staff reviewers.

## 2. MVP scope (closed pilot)

**Must**
1. Bilingual responsive PWA, English default, Bangla one tap away (ADR 0006).
2. Sign-in by phone OTP (primary), Google, or email; one identity, two workspaces (renter and lister).
3. Guided listing wizard with save and resume; assisted mode for field staff.
4. Authority grants: owner self-declaration, or representative consent by OTP to the owner's phone.
5. Staff review console with queues, evidence viewer, reason codes and audit trail.
6. Listing state machine; reconfirmation reminders; auto-hide on expiry.
7. One-tap reconfirm or mark-rented through a signed SMS link.
8. Structured search with hard filters, list view by default, approximate map preview.
9. Listing detail with evidence chips, freshness, total monthly cost and move-in cost.
10. Enquiry and text chat (persisted, idempotent, with block and report).
11. Phone reveal with consent and logging; WhatsApp deep link.
12. Favourites.
13. Reports (fake listing, scam, harassment) that open a case.
14. Event instrumentation for every pilot metric.
15. Security and privacy baselines (§13).

**Should:**
- saved searches and alerts
- natural-language search (behind a flag)
- AI listing assistant for staff
- commute time to one saved place
- Dhaka-reality filters
- share card
- To-Let QR board
- renter checks: dated "Phone checked" and "ID checked" chips that owners see when a renter messages (ADR 0008)

**What it costs (ADR 0019):** renters pay nothing; owners pay ৳299 once for each place, nothing until launch.

**Later (Phase 5, ADR 0019):** Owner Pro, ৳999 a month, shown now as "Coming soon". It includes:
- Boost, always labelled Sponsored;
- a premium QR board;
- a fair-rent guide;
- tools for several places.

**Could:**
- reviews
- visit slots
- reverse listing
- price insights
- lister performance dashboard

## 3. Page inventory

| Page | Surface | Status |
|---|---|---|
| Landing | public | built, area counts stream independently |
| Search results | public | built, 24 per page with map and date groups |
| Listing detail | public | built |
| Owner listing flow | lister | built, owner submissions only during the pilot |
| Trust and safety, About, Help, Terms, Privacy | public | built |
| Sign-in (OTP) | auth | built, channels depend on configuration |
| Saved, Messages, Alerts, Settings | renter | built |
| Units dashboard, Unit detail, Enquiries | lister | built through My places and Messages |
| Review queues, Cases, Audit log | admin | staff console and audit events built |

## 4. Trust rules (product-critical, never break)

- Price is never "Negotiable" or "Call for price". Show the true monthly total with its basis; label unknown parts as unknown.
- No bare "Verified" badge: use evidence chips that name the check and its date.
- Freshness ("Confirmed 6 h ago") is visible on every card and detail page.
- Never invent metrics, user counts, testimonials, ratings, press or partner logos.
- Listing photos are real: never AI-generated or AI-altered. Marketing art may be stock or AI, clearly not a listing.
- Privacy: the public UI never shows an exact address, house number, precise map pin, phone number (before an explicit reveal), NID or document images.
- Sponsored items are labelled and look different from trust signals.

## 5. Non-functional targets

| Area | Target |
|---|---|
| Performance | LCP ≤ 2.5 s on mid-range Android over 4G; initial JS ≤ 170 KB gzip on public pages; CLS ≤ 0.1; INP ≤ 200 ms; API p95 ≤ 300 ms (search), ≤ 150 ms (reads) |
| Freshness | A status change is visible in search within 60 s |
| Availability | 99.5% monthly in the pilot |
| Data | RPO ≤ 15 min, RTO ≤ 4 h, monthly restore drill |
| Security | OWASP ASVS level 2; no open critical or high findings at release |
| Accessibility | WCAG 2.2 AA on core tasks in both languages; touch targets ≥ 44 px |
| Localisation | 100% of UI strings in bn and en; Bangla numerals and lakh grouping in bn |
| Devices | Works on 2 GB RAM Android, Chrome 100+; checked at 390, 768, 1024 and 1440 wide |
| Privacy | No private field in any public response (contract-tested) |
