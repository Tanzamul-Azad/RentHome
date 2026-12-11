# Rent-a-Home — Master Plan

> Working name: **Bangladesh Rental Marketplace** (brand still open).
> Source: *Bangladesh Rental Marketplace — Software Investor Proposal* (56 pp., 9 Dec 2026), which itself condenses the founder's Product Blueprint v1.0 and Strategy Blueprint v2.0.
> Status: **Draft v0.1, 10 Dec 2026.** Everything marked *assumption* must be replaced with measured or quoted numbers before it goes into an investor document.

---

## সারসংক্ষেপ (Bangla summary)

- **প্রপোজালটা শক্ত।** সমস্যা (পুরনো/ভুয়া লিস্টিং, অকারণ ফোন-ঘোরাঘুরি) আর সমাধান (মালিকের অনুমতি যাচাই, তারিখসহ "খালি আছে" কনফার্মেশন, একটা এলাকা থেকে শুরু) পরিষ্কার। বেশিরভাগ ডিজাইন সিদ্ধান্ত ঠিক আছে।
- **দুর্বল জায়গা চারটা:** (১) শুধু বিজ্ঞাপন দিয়ে আয় এক এলাকায় দাঁড়ায় না, প্রপোজালের নিজের হিসাবেই মাসে ~২.২৫ লাখ টাকা ঘাটতি; (২) ৯০ দিনে ইঞ্জিনিয়ারিং বাজেট ২ লাখ টাকা দিয়ে ইন্ডাস্ট্রি-গ্রেড প্রোডাক্ট হয় না, যদি না ফাউন্ডাররা নিজেরাই ডেভেলপার হন; (৩) SEO, ফেসবুক গ্রুপ, ফোন/WhatsApp-এর মতো বাস্তব ঢাকার আচরণ প্রায় নেই; (৪) কম্পিটিটর বেঞ্চমার্ক শুধু ওয়েবসাইটের বর্ণনা, হাতে-কলমে টেস্ট না।
- **মূল নীতি:** *ভিত্তি ইন্ডাস্ট্রি-গ্রেড, ফিচার মিনিমাম।* আর্কিটেকচার, ডেটাবেস, সিকিউরিটি, CI/CD প্রথম দিন থেকে প্রোডাকশন মানের। কিন্তু প্রথম রিলিজে শুধু সেই ফিচার যা "ভাড়াটিয়া একটা সত্যিকারের খালি ইউনিটের মালিকের কাছে পৌঁছাল কিনা" প্রমাণ করে।
- **যেটা আমাদের আলাদা করবে:** "সতেজতা" (কত ঘণ্টা আগে খালি কনফার্ম হয়েছে), প্রমাণসহ ট্রাস্ট চিপ, মোট মাসিক ও ঢোকার খরচ, ক্যাম্পাস/অফিস পর্যন্ত যাতায়াত সময়, QR কোডসহ টু-লেট বোর্ড, আর ঢাকার বাস্তব ফিল্টার (গ্যাস লাইন, লিফট, জেনারেটর/IPS, পানি, শুধু মেয়েদের মেস, ব্যাচেলর চলবে কিনা)।
- **AI যেভাবে ব্যবহার হবে:** বাংলা/ইংরেজি/বাংলিশ ভাষায় সার্চ, এলোমেলো বর্ণনা বা ফেসবুক পোস্ট থেকে লিস্টিং তৈরি, ছবি যাচাই (ডুপ্লিকেট, ছবিতে ফোন নম্বর), প্রতারণার সংকেত, ন্যায্য ভাড়ার আন্দাজ, আর কোন লিস্টিং কতদিন খালি থাকবে তার পূর্বাভাস। **AI কখনো নিজে অনুমোদন দেবে না।** সব ট্রাস্ট সিদ্ধান্ত নেবে মানুষ।
- **স্ট্যাক:** TypeScript monorepo, Next.js (PWA + SSR), NestJS modular monolith, PostgreSQL + PostGIS, Redis/BullMQ, S3-compatible storage, Docker, GitHub Actions, Cloudflare। ML সার্ভিস (Python) আসবে ফেজ ৩-এ, যখন যথেষ্ট ডেটা জমবে।

---

## Table of contents

1. [Review of the proposal](#1-review-of-the-proposal)
2. [Product strategy](#2-product-strategy)
3. [Feature strategy: keep, cut, defer, add](#3-feature-strategy-keep-cut-defer-add)
4. [The intelligence layer (AI/ML)](#4-the-intelligence-layer-aiml)
5. [Requirements gathering plan](#5-requirements-gathering-plan)
6. [System architecture](#6-system-architecture)
7. [Tech stack](#7-tech-stack)
8. [Database design](#8-database-design)
9. [API design](#9-api-design)
10. [Search, geo and ranking](#10-search-geo-and-ranking)
11. [Messaging, contact and notifications](#11-messaging-contact-and-notifications)
12. [Media pipeline](#12-media-pipeline)
13. [Security and privacy](#13-security-and-privacy)
14. [UI/UX plan](#14-uiux-plan)
15. [Frontend architecture](#15-frontend-architecture)
16. [DevOps: repo, CI/CD, environments, observability](#16-devops-repo-cicd-environments-observability)
17. [Quality and testing](#17-quality-and-testing)
18. [Team and budget reality check](#18-team-and-budget-reality-check)
19. [Roadmap](#19-roadmap)
20. [Legal and compliance workstream](#20-legal-and-compliance-workstream)
21. [Risk register](#21-risk-register)
22. [Open decisions for the founders](#22-open-decisions-for-the-founders)
23. [Next 14 days](#23-next-14-days)

---

## 1. Review of the proposal

### 1.1 What the proposal gets right (keep all of it)

| Area | Why it is right |
|---|---|
| **Problem framing** (pp. 2, 4) | The value unit is "a useful conversation with an authorised lister about a unit that is still available", not page views. That is measurable and hard for competitors to fake. |
| **One-neighbourhood wedge** (p. 8) | Marketplaces die from thin liquidity. Rampura / Banasree / Dhanmondi with students first is the right size. |
| **Unit ≠ listing ≠ building** (pp. 15, 23) | Seats, rooms and whole flats in one building are different products. Most local sites get this wrong. |
| **Six scoped checks instead of one "Verified" badge** (p. 16) | Honest, defensible, and a visible differentiator. |
| **Publication and availability as independent states** (p. 18) | Prevents the main failure mode in the market (stale listings). |
| **Free core, monetise exposure later** (p. 30) | Correct for a two-sided market that has no liquidity yet. |
| **Retry-safe APIs, explicit public field allowlist** (pp. 23–24) | Production-grade thinking, not demo thinking. |
| **Gates and stop conditions** (pp. 39, 42) | Investors trust a team that says in advance what failure looks like. |
| **Honest labelling of assumptions** | Every number is flagged as illustrative. Keep this discipline. |

### 1.2 Gaps and weaknesses

| # | Gap | Evidence in the proposal | What this plan does about it |
|---|---|---|---|
| G1 | **Revenue model is weak at one-neighbourhood scale.** | Middle case: BDT 58k revenue, −225.6k/month operating result (p. 34). Break-even needs 93 sponsor packages and ~97k eligible sessions/month (p. 35). | Keep ads, but test **landlord/mess-operator tools** and a **To-Let QR board** early as revenue sources tied to supply. Add a **Rent Index** data product later (§3.5). |
| G2 | **Budget does not match an industry-grade build.** | BDT 200k for product, design and engineering over 90 days (p. 36). | §18: either founders are the engineers, or the request must grow. Budget is stated as a range for each case. |
| G3 | **Little about SEO and shareability.** | Not covered. Rental search in Bangladesh starts on Google ("to-let Rampura") and in Facebook groups. | SSR area pages, structured data, auto-generated share cards for Facebook/WhatsApp (§10.5, §14). |
| G4 | **Dhaka contact behaviour is under-modelled.** | Text chat and in-app audio calls are central (p. 20). In practice most people phone or use WhatsApp. | Chat first, plus a logged, consented **phone reveal** and a **WhatsApp deep link**. In-app WebRTC calling is deferred (§11). |
| G5 | **The reconfirmation burden may push owners away.** | Every 2–3 days (p. 18). Elderly owners will not open an app that often. | **One-tap reconfirm via SMS/WhatsApp signed link**, adaptive cadence per category, and an ML-predicted cadence later (§4, F-ML5). |
| G6 | **Competitor benchmark is desk research only.** | p. 7 lists self-described features. | §5.3: hands-on teardown with a fixed search script and a scoring matrix. |
| G7 | **Local "reality" attributes are missing.** | Field lists are generic (p. 15). | Add gas (line/cylinder), generator/IPS, water supply, lift, security guard/CCTV, female-only / male-only / family / bachelor-allowed, advance months, waterlogging in monsoon (§3.4). |
| G8 | **Abuse economics of OTP.** | Not covered. SMS pumping fraud can burn the SMS budget. | Turnstile, per-number and per-IP limits, spend caps (§13). |
| G9 | **Approximate location could leak.** | p. 11 says "approximate area only" but gives no method. | Stable per-unit offset with a fixed seed, never re-randomised per request; snap to an area polygon (§10.3). |
| G10 | **No team, entity or cash confirmed.** | p. 44. | §22 lists founder decisions that block investor conversations. |

### 1.3 Corrections to carry forward

- Cite the **SVRS 2023** figures (33.63% Dhaka Division vs 13.35% national), not the older 45%/19.08% news figures. The proposal already fixes this; keep it fixed in pitch decks.
- Payment and Settlement System Act 2024: counsel must confirm the act number and the current directions (the sources disagree, p. 26).
- "Stale-listing rate" is unknown market-wide (p. 5). Never claim "X% of listings are fake" without our own audit.

### 1.4 Verdict

The proposal is a strong **trust and operations** design and a weak **growth and revenue** design. This plan keeps the trust core intact, adds the growth surfaces the market actually uses (Google, Facebook, phone, WhatsApp, physical To-Let boards), and puts an intelligence layer on top that is useful without data on day one and gets better as data accumulates.

---

## 2. Product strategy

### 2.1 Positioning

> **"Every vacancy here is real, current, and offered by someone with permission. You see what it really costs and how long it takes to get there, before you make a single call."**

Competitors compete on *quantity of listings*. We compete on **freshness, honesty and fit**, measured and shown on every card.

### 2.2 Personas

| Persona | Core job | Key fear | Design implication |
|---|---|---|---|
| **Rafi, 20, student** (seat/mess) | Find a seat ≤ BDT 6,000 near campus from a fixed date | Wasted trips, rude mess managers, hidden charges | Mobile-only, low data, Banglish search, commute to campus |
| **Nusrat, 22, female student** | Safe female-only seat | Safety, unknown roommates | Female-only filter, verified-lister emphasis, safety guidance |
| **Tanvir, 27, job holder** (bachelor room/flat) | Room near office he can afford, "bachelor allowed" | Bachelor bans discovered on the phone | Bachelor-allowed filter, commute to office, total cost |
| **Family (Karim household)** | 2–3 bed flat with lift, gas line, near school | Mismatch between photos and reality | Rich facts, property reviews, floor/lift/gas filters |
| **Mr. Haque, 62, owner** | Fill the flat fast with a decent tenant, without phone spam | Technology, strangers, wrong people calling | Assisted listing, SMS one-tap actions, Bangla-first, large UI |
| **Mess operator** (8–40 seats) | Keep seats full all year | Churn every semester | Multi-seat inventory, seat calendar, repeat listing, later paid tools |
| **Caretaker / agent** | List on behalf of owner | Being blocked without authority | Owner-consent flow via OTP to owner's phone |
| **Staff reviewer** | Approve or reject quickly and correctly | Fraud, ambiguous papers | Queue UI, evidence viewer, reason codes, AI pre-checks |

### 2.3 North-star and guardrail metrics

- **North star:** *Qualified connections per week*: unique tenant–unit pairs that got a relevant human reply within 24 h (p. 12 definition).
- **Supply health:** active units, % confirmed in the last 72 h, stale rate from random audits (≤ 10%).
- **Demand health:** choice coverage (≥ 60% of searches show ≥ 3 eligible units), week-2 return of active searchers.
- **Trust:** substantiated fraud per 1,000 published units, median verification time (≤ 2 business days).
- **Unit economics:** cost per active unit, cost per replied-to tenant.

These map directly to the proposal's pilot gates (p. 39). Analytics is designed around them from day one (§16.6).

---

## 3. Feature strategy: keep, cut, defer, add

### 3.1 How features are scored

Every feature gets a score before it enters a sprint:

| Criterion | Question | Weight |
|---|---|---|
| **Demand** | Did renters/owners raise it unprompted in interviews, or does it remove a measured drop-off? | 3 |
| **Liquidity impact** | Does it increase qualified connections or active supply? | 3 |
| **Differentiation** | Can a competitor copy it in a week? | 2 |
| **Feasibility** | Can our team build and operate it at the current stage, at acceptable cost? | 2 |
| **Risk** | Legal, privacy, safety or fraud exposure (negative score) | −2 |

Features under the bar go to the backlog with the reason recorded. This is the defence against "pie in the sky" scope.

### 3.2 Cut or defer (the "pie in the sky" list)

| Idea | Decision | Reason |
|---|---|---|
| In-app wallet / stored balance (bKash top-up) | **Cut until legal sign-off** | Stored value raises payment-regulation questions (p. 32). Use per-campaign checkout through a licensed gateway instead. |
| Escrow, rent collection, deposits | **Cut** | Regulated, dispute-heavy, different business (p. 43). |
| Property sales / land | **Defer to a separate product** | Different diligence and fraud profile (p. 9). |
| In-app audio calls (WebRTC) | **Defer to Phase 3** | Cost, poor networks, browser background limits. Phone reveal + WhatsApp covers the need. |
| Video calls, chat search | **Cut** (the founder already excluded them) | — |
| Native iOS/Android apps | **Defer.** Ship the PWA to the Play Store as a TWA early. | Native only when PWA limits block a task (p. 43). |
| Live face / liveness checks | **Defer** | Necessity and legal review first (p. 25). |
| Public tenant ratings by landlords | **Private pilot only** | Retaliation and discrimination risk (p. 21). |
| AI auto-approval of listings or identities | **Never** | Trust decisions stay human (Q62). |
| AI-generated floor plans, AR tours, 3D | **Cut** | Low demand vs effort at this stage. |
| Blockchain title records / NFTs | **Cut** | No user problem solved. |
| Roommate matching | **Defer to Phase 4** | Safety and privacy design needed first. |
| Microservices / Kubernetes at launch | **Cut** | A modular monolith is faster, cheaper and easier to secure at this scale (§6). |
| Home-services booking | **Defer** | Ads → directory → consented leads → booking only with proven demand (p. 43). |

### 3.3 MVP scope (closed pilot), MoSCoW

**Must (pilot cannot answer its question without these)**
1. Bilingual (Bangla default, English) responsive PWA.
2. Sign-in: phone OTP (primary), Google, email/password. One identity, two workspaces.
3. Guided listing wizard with save/resume; **assisted listing mode** for field staff.
4. Authority grants: owner self-declaration + representative consent via **OTP to the owner's phone**.
5. Staff review console: queues, evidence viewer, reason codes, request-missing-items, audit trail.
6. Listing state machine with independent review/availability states; reconfirmation reminders; auto-hide on expiry.
7. **One-tap reconfirm / mark-rented via SMS link** (signed, single-purpose, expiring).
8. Structured search with hard filters, list view default, approximate map preview.
9. Listing detail with **evidence chips + freshness**, total monthly cost, move-in cost.
10. Enquiry + text chat (persisted, idempotent, block/report).
11. Phone reveal with consent and logging; WhatsApp deep link.
12. Favourites.
13. Reports (fake listing, scam, harassment) → case workflow.
14. Event instrumentation for every pilot metric (p. 40).
15. Security baseline (§13) and privacy baseline (field allowlists, EXIF strip, private evidence bucket).

**Should (pilot is much better with these; build if they fit)**
- Saved searches + new-match alerts (in-app + email; push opt-in).
- **Natural-language search (AI, F-AI1)** behind a feature flag, structured search always available.
- **AI listing assistant (F-AI2)** for field staff first.
- Commute time to one saved place (campus/office), straight-line + road distance.
- Dhaka reality filters (§3.4).
- Auto-generated share card (OG image) for Facebook/WhatsApp.
- To-Let QR board (print-ready PDF).

**Could (after the pilot gates pass)**
- Reviews (property + landlord) with mutual confirmation.
- Visit slot proposals in chat.
- Reverse listing ("tenant request") with anonymised matching.
- Price insights (area median bands).
- Lister performance dashboard (views, saves, enquiries, reply time).

**Won't (this phase):** see §3.2.

### 3.4 Dhaka-reality attributes (cheap, high demand)

These turn into filters, card badges and wizard fields. They came up repeatedly in the source blueprint's spirit and in local rental practice. Interviews will confirm them (§5).

| Attribute | Values | Why it matters |
|---|---|---|
| Tenant type allowed | Family / bachelor (male) / bachelor (female) / any | Bachelor bans are the #1 wasted-call reason (assumption, verify in interviews) |
| Gender (for seats/mess) | Female-only / male-only | Safety, mess norms |
| Gas | Line gas / cylinder / none | Big monthly cost difference |
| Power backup | Generator / IPS / none | Load-shedding |
| Water | 24 h / scheduled / tank | Daily quality of life |
| Lift, floor | Yes/no, floor N of M | Families, elderly |
| Advance / deposit | Months of advance | Real move-in cost |
| Service charge | BDT / included | Total cost |
| Meals (mess) | Included / optional / none | Seat price comparability |
| Security | Guard / CCTV / gated | Safety |
| Waterlogging in monsoon | Owner-declared + tenant-reported | Dhaka-specific pain |
| Parking | Car / bike / none | Families |
| Rooftop access, balcony | Yes/no | Common asks |

### 3.5 Novelty features: what makes people care

These are the features that make the product *interesting*, not just correct. Each one is cheap enough to ship within the stage shown.

| # | Feature | Stage | Why people will care | Why it is defensible |
|---|---|---|---|---|
| N1 | **Freshness pulse**: "Vacancy confirmed 6 h ago by owner" on every card, colour-coded | MVP | Directly kills the biggest pain (stale ads) | Needs our reconfirmation ops behind it |
| N2 | **Evidence chips** instead of "Verified": phone ✓, authority ✓ 7 Dec, photos ✓ 7 Dec | MVP | People trust specifics | Needs staff review behind it |
| N3 | **True cost card**: rent + service + est. utilities + gas = monthly; + advance = move-in cash needed | MVP | Answers the first question every renter asks | Structured data competitors don't collect |
| N4 | **QR To-Let board**: owner gets a printable To-Let sign with a QR code to the verified listing | MVP/Should | Dhaka is full of hand-written To-Let signs. We upgrade them instead of fighting them. | Offline acquisition channel, physical evidence the unit exists, and later a paid premium board (revenue, G1) |
| N5 | **Commute check**: "22 min to BUET by rickshaw/bus, 35 min at 9 am" | Should → Phase 3 (traffic-aware) | Traffic decides where people live in Dhaka | Routing + our own commute data |
| N6 | **One-tap owner actions by SMS/WhatsApp** ("Still vacant? Yes / Rented") | MVP | Owners never need to open the app | Ops + signed-link infra |
| N7 | **Scam shield**: warnings when chat mentions advance payment before a visit; "never pay before seeing" guidance | MVP (rules) → Phase 3 (ML) | Advance-payment scams are common (assumption, verify) | Builds trust reputation |
| N8 | **Share cards** for Facebook groups / WhatsApp: auto image with price, area, freshness, QR | Should | Meets users where they already are; free distribution | Each share advertises our freshness promise |
| N9 | **Reverse listing / "Tell owners what you need"**: tenant posts an anonymised need; matching owners get notified | Could | Liquidity when supply is thin; owners like pre-qualified demand | Matching engine + consent design |
| N10 | **Rent Index**: public monthly median rent by area and type | Phase 3 | Press coverage, SEO, investor story | Only we have dated, verified rent data |
| N11 | **"Is this a fair price?"** badge on listings and price suggestion for owners | Phase 3 (ML, F-ML1) | Everyone wants to know if they are being overcharged | Needs our dataset |
| N12 | **Responsiveness badge**: "Usually replies in ~30 min" (measured) | Could | Saves renters from dead contacts | Measured, not self-declared |
| N13 | **Move-in checklist + local services** (movers, internet, furniture), clearly labelled sponsored | Phase 4 | Useful at the moment of moving | First ad inventory with real intent |

---

## 4. The intelligence layer (AI/ML)

### 4.1 Principles

1. **AI assists, humans decide trust.** AI may parse, suggest, flag and rank. It never approves an identity, authority or listing, and never sanctions a user by itself.
2. **Useful on day one without our own data.** Phase 1 uses hosted LLMs, vision models and deterministic algorithms (perceptual hashing, rules). Trained ML models come when we have enough labelled events.
3. **Every AI feature has a fallback.** If the model times out or is wrong, the non-AI path still works (structured search, manual wizard, human review).
4. **Privacy by construction.** No NID, raw documents, exact addresses, phone numbers or private chat text go to a third-party model unless counsel approves that processor and use. Redact before sending.
5. **Measured, not claimed.** Each feature has an offline eval set in the repo and an online metric. Nothing ships on a demo.
6. **Cost-capped.** Per-feature budgets, caching, cheapest model that passes the eval, kill switch per feature flag.

### 4.2 Feature catalogue

Stages: **A** = MVP/pilot (hosted models + rules), **B** = after ~3–6 months of data, **C** = scale.

#### Stage A: works from day one

| ID | Feature | User value | Method | Guardrails | Success metric |
|---|---|---|---|---|---|
| **F-AI1** | **Natural-language search** in Bangla, English and Banglish ("rampura te meyeder seat 5000 er moddhe jan theke") | Search the way people talk | LLM with strict JSON-schema output → validated against our enums and area dictionary → normal structured query. Area synonyms and transliteration table (রামপুরা / rampura / ramphura). | Parsed filters are shown as editable chips. Ambiguity → clarifying question. Timeout → structured search. | ≥ 95/100 correct parses on the labelled set (p. 19 gate); % of NL searches that end in an enquiry |
| **F-AI2** | **Listing assistant**: owner or field agent types, pastes a Facebook post, or (later) speaks; wizard fields are pre-filled | Cuts listing time for low-literacy owners and field staff | LLM extraction to the listing schema; confidence per field; never fills authority/evidence fields | Owner must confirm every field; low-confidence fields highlighted | Minutes per assisted listing (target −40%), field correction rate |
| **F-AI3** | **Photo quality and safety checks** | Better listings, no leaked private data | Deterministic: EXIF strip, blur/darkness score, resolution. Vision model: detect faces, ID cards, phone numbers or house numbers in images (OCR); classify room type | Flag → owner fixes or staff reviews; nothing silently deleted | % images flagged, false-flag rate on a reviewed sample |
| **F-AI4** | **Duplicate and stolen-photo detection** | Kills fake listings that reuse photos | Perceptual hashes (pHash/dHash) stored per image; Hamming-distance lookup across all units. Later, image embeddings in pgvector for near-duplicates. | Common-area photos are legitimately shared (p. 17) → human review, not auto-block | Precision of "duplicate" flags on reviewed cases |
| **F-AI5** | **Reviewer co-pilot**: a pre-check summary per case: missing items, name mismatch, price outlier vs area, duplicate hits, OCR of submitted bill/deed to help match names | Faster, more consistent review | Rules + OCR (Bangla-capable OCR to be benchmarked) + LLM summary of *non-sensitive* metadata | Advisory panel only; reviewer decision and reason code are mandatory | Median review minutes, inter-reviewer agreement |
| **F-AI6** | **Scam and abuse signals** | Safer chat | Stage A: keyword/pattern rules in Bangla+English (advance payment, "bKash first", off-platform pressure) → warning banner to the recipient. Account-level rules: many listings from one phone, burst creation, price far below area median | Warnings, not blocks. Blocks only by staff. | Reports per 1,000 conversations, substantiated fraud rate |
| **F-AI7** | **Bilingual support assistant** | 24/7 answers in Bangla | RAG over our help articles only; opens a case or hands over to a human | Never handles fraud, disputes, payments or legal; never sees private documents | Deflection rate with CSAT ≥ human baseline |
| **F-AI8** | **Description translation** bn ↔ en | Non-Bangla readers (foreign students, NGO staff) | LLM translation, cached per listing version, labelled "auto-translated" | Original always shown | Usage, report rate |

#### Stage B: our own data starts paying off

| ID | Feature | Data needed | Method |
|---|---|---|---|
| **F-ML1** | **Fair-rent estimate / price insight** ("typical for shared seats in Rampura: BDT 4,800–6,200") and owner price suggestion | A few hundred confirmed listings per area × type | Start with area × type median bands (no ML) once n ≥ 30. Then gradient-boosted regression (LightGBM) on attributes, with quantile outputs for honest ranges. |
| **F-ML2** | **Learning-to-rank** for "best match" | Search impressions, clicks, saves, enquiries, replies | Stage A uses a transparent rule score (§10.4). Stage B trains a LightGBM ranker on *replied enquiries*, not clicks, so we optimise for real connections. Hard filters always applied first. |
| **F-ML3** | **Reply-likelihood** per lister | Enquiry → reply events | Measured median reply time first (N12). Model later to down-rank chronically unresponsive listers and to pick who gets reverse-listing (N9) notifications. |
| **F-ML4** | **Personalised feed and alerts** | Saves, views, "not interested" | Content-based similarity on structured attributes + embeddings; strict deduplication and quiet hours (p. 20) |
| **F-ML5** | **Vacancy survival model**: probability a unit is still vacant after *t* days | Confirm/rent/expire history | Survival analysis (Cox / gradient-boosted survival). Used to (a) set **adaptive reconfirm cadence** per unit (cheap seats in January fill fast → remind more often; family flats less), and (b) show "high demand, likely to go soon". Directly cuts the owner burden from G5. |
| **F-ML6** | **Fraud risk score** | Labelled case outcomes | Gradient-boosted classifier on account, listing, device and behaviour features → orders the review queue, never decides |

#### Stage C: scale and data products

- **Traffic-aware commute** using our own aggregated trip-time observations plus a routing engine.
- **Rent Index** published monthly (N10); B2B housing insights (p. 43).
- **Semantic search** over descriptions (pgvector embeddings) mixed with structured filters.
- **Voice listing** in Bangla once speech-to-text quality is benchmarked on real owner recordings.

### 4.3 AI platform architecture (feasible for a small team)

```mermaid
flowchart LR
  subgraph API[NestJS modular monolith]
    F[Feature modules<br/>search, listings, review, chat] --> G[AI Gateway module]
  end
  G -->|redacted prompt + JSON schema| P[(Hosted LLM / vision APIs)]
  G --> C[(Redis cache)]
  G --> L[(ai_calls log<br/>minimised)]
  F --> H[pHash + rules<br/>in workers]
  subgraph Later[Phase 3+]
    W[(Postgres read replica)] --> T[Python ML service<br/>FastAPI + LightGBM]
    T -->|scores written back| DB[(PostgreSQL)]
  end
```

- **AI Gateway module** (one place in the backend): provider adapters (swap models without code changes), prompt registry with versions, Zod output schemas, PII redaction, per-feature token budgets, caching, timeouts, retries, feature flags and a kill switch.
- **Model choice:** smallest model that passes the eval set. Start with a fast, cheap tier (for example Claude Haiku 5.5) for parsing and extraction; escalate to a larger model (for example Claude Sonnet 5.5) only for the reviewer summary if evals show the need. Check current prices before budgeting.
- **Evals in CI:** `/evals/<feature>/*.jsonl` golden sets (Bangla, English, Banglish, typos). A prompt or model change that drops below threshold fails the build.
- **Vectors:** `pgvector` inside the existing Postgres, with no separate vector database.
- **Classical ML (Stage B):** a small Python service (FastAPI, LightGBM, scikit-learn) reading from a read replica, training on a schedule, writing scores back to tables. No real-time ML serving infrastructure until it is needed.
- **Data flywheel:** every search, impression, enquiry, reply, reconfirm and audit outcome is logged with the listing *version* (p. 40). These are the training labels for F-ML1 to F-ML6. Instrumentation is a Must in the MVP because of this.

### 4.4 AI cost control

- Cache NL-search parses by normalised query text (popular queries repeat a lot).
- Run extraction once per listing *version*, not per view.
- Budgets per feature per day; alert at 80%; degrade to non-AI path at 100%.
- Track cost per qualified connection, including AI spend, in the weekly review.

---

## 5. Requirements gathering plan

### 5.1 Activities (Weeks 1–4)

| Activity | Output | Owner |
|---|---|---|
| Founder workshops (3 × 2 h) | Confirmed vision, scope, Q1–Q4 decisions the proposal says are missing | PM |
| Renter interviews (30–50, incl. people who *failed* to find housing) | Interview synthesis, top pains ranked, Dhaka-reality attribute list validated | Researcher/designer |
| Owner/mess-operator interviews (20–30, incl. people who *refused* to list) | Supply objections, acceptable evidence, reconfirm channel preference | Field lead |
| Field observation (1 week in candidate areas) | Count of To-Let boards, mess density, price bands | Field |
| Competitor teardown (§5.3) | Scored matrix, screenshots, gaps | PM + designer |
| Concierge study (30-day lower-cash route, p. 37) | Real supply register and measured friction *before* code is written | Ops |
| Legal intake (§20) | Questions list to counsel, evidence matrix draft | Founder |

### 5.2 Artifacts produced

- **PRD** (product requirements) per release, with user stories + Gherkin acceptance criteria.
- **SRS / NFR sheet** (§5.4).
- **Domain glossary** (unit, listing version, grant, attestation, case…), shared by engineering, ops and legal.
- **Event dictionary** (analytics + domain events), frozen before the pilot (p. 40).
- **ADRs** (architecture decision records) in `docs/adr/`.
- **Data inventory**: per field, purpose, legal basis, visibility, retention, deletion (p. 25).

### 5.3 Competitor teardown method

Same week, same frozen search: *area = Rampura, type = shared seat, budget ≤ 6,000, move-in next month*. Run on THE TOLET, Property64, Bikroy property, Rents (if accessible), and two Facebook groups.

| Score (0–3) | Criterion |
|---|---|
| Results | Eligible distinct units in first 30 results |
| Freshness | Share still available when contacted after 7 days |
| Cost to contact | Credits/fees/steps before contact |
| Price clarity | Per-seat vs per-room clarity, extra charges shown |
| Time to useful reply | Minutes |
| Trust signals | Specific vs generic badges |
| Mobile performance | Load time on a mid-range Android on 4G |
| Bangla quality | Native vs machine-translated |

Repeat the teardown quarterly. It becomes a slide in every investor update.

### 5.4 Non-functional requirements (targets)

| Category | Target |
|---|---|
| Performance | Search result usable in ≤ 3 s on mid-range Android / 4G (p. 29); API p95 ≤ 300 ms for search, ≤ 150 ms for reads; LCP ≤ 2.5 s |
| Freshness | Status change visible in search ≤ 60 s (p. 29) |
| Availability | 99.5% monthly in pilot, 99.9% after public launch |
| Data durability | RPO ≤ 15 min (point-in-time recovery), RTO ≤ 4 h; restore drill monthly |
| Security | OWASP ASVS Level 2; zero critical/high findings open at release |
| Accessibility | WCAG 2.2 AA on core tasks in both languages |
| Localisation | 100% UI strings in bn + en; Bangla numerals and lakh grouping in bn locale |
| Device | Works on 2 GB RAM Android, Chrome 100+; initial JS ≤ 170 KB gzip on public pages |
| Privacy | No private field in any public response (contract-tested) |

---

## 6. System architecture

### 6.1 Style: modular monolith

One deployable backend with strict internal module boundaries, plus separate worker processes from the same codebase. This matches the proposal (p. 22) and is the right call for a team of 3–6 engineers: one database transaction across modules, one deploy, simple debugging. Modules talk through service interfaces and domain events, so any one of them (search, messaging) can be extracted later if metrics justify it.

```mermaid
flowchart TB
  U[Renter / Lister PWA<br/>Next.js SSR] -->|HTTPS| CF[Cloudflare<br/>CDN, WAF, Turnstile]
  A[Admin console<br/>Next.js, separate domain] --> CF
  CF --> API[API: NestJS modular monolith]
  CF --> WS[Realtime gateway<br/>Socket.IO]
  API --> PG[(PostgreSQL + PostGIS<br/>pg_trgm, pgvector)]
  API --> R[(Redis<br/>cache, rate limit, queues, presence)]
  WS --> R
  API --> OB[Outbox table]
  OB --> WK[Workers: BullMQ<br/>notifications, media, reminders, expiry, AI, search sync]
  WK --> PG
  WK --> S3P[(Private bucket<br/>evidence, originals)]
  WK --> S3M[(Public media bucket)] --> CDN[CDN]
  WK --> V[Vendors: SMS, email, push,<br/>maps, LLM, payments]
```

### 6.2 Backend modules

| Module | Owns | Notes |
|---|---|---|
| `identity` | users, auth methods, sessions, OTP, role profiles, consents | Step-up auth for sensitive actions |
| `geo` | divisions → districts → thanas → areas, polygons, synonyms (bn/en/translit) | Seeded from census boundaries (p. 6, source 18) + OSM |
| `inventory` | buildings, units, listing versions, media refs, state machine | Core domain |
| `authority` | grants (owner/representative), scope, validity, revocation | Revocation cascades to discoverability |
| `verification` | cases, checks (6 types), evidence refs, reviewer decisions, QA sampling | Separate access path for evidence |
| `availability` | attestations, reminder schedules, expiry, one-tap links | Uses scheduled jobs |
| `discovery` | search, ranking, saved searches, alerts, feed | Reads only the public projection |
| `messaging` | enquiries, conversations, messages, phone reveals, blocks | Idempotent sends |
| `trust` | reports, cases, sanctions, appeals | Case state machine (p. 28) |
| `reputation` | reviews, confirmations, aggregates | Phase 2 |
| `notifications` | templates (bn/en), preferences, channels, delivery log | Quiet hours, dedupe |
| `commerce` | campaigns, boost, sponsors, orders, ledger | Phase 3; immutable ledger entries |
| `ai` | AI gateway (§4.3) | — |
| `analytics` | event emission, metric snapshots | No PII in events |
| `audit` | append-only audit log | Every staff action and sensitive read |

### 6.3 Key design patterns

- **Transactional outbox:** a domain change and its event are written in the same Postgres transaction; workers publish to queues. No lost notifications, no ghost events.
- **Idempotency keys** on every mutating endpoint (p. 24): stored with the response for 24 h.
- **Optimistic concurrency:** each listing version has `version`; writes carry `expectedVersion`; stale edits get `409` with the current state.
- **Public projection:** `discoverable_units` view/table maintained transactionally. It contains only allowlisted fields and only units where *approved ∧ available ∧ authority valid ∧ confirmed within window*. Search never touches private tables.
- **Monotonic state:** jobs carry the version they were created for. An older reminder or job can never reopen a unit closed later (p. 18).

### 6.4 Listing lifecycle

```mermaid
stateDiagram-v2
  [*] --> Draft
  Draft --> InReview: submit
  InReview --> ChangesRequested: missing items
  ChangesRequested --> InReview: resubmit
  InReview --> Rejected: reject (appealable)
  InReview --> Approved: approve
  state Approved {
    [*] --> Available
    Available --> StaleHidden: reconfirm window expired
    StaleHidden --> Available: owner confirms (no material change)
    Available --> Rented: mark rented
    Available --> Unavailable: withdraw
    Rented --> Available: explicit reactivation
  }
  Approved --> InReview: material edit
  Approved --> Suspended: authority revoked / case hold
  Suspended --> InReview: authority restored
```

Discoverable = `Approved.Available` ∧ grant valid ∧ no case hold.

---

## 7. Tech stack

> **Update, 11 Dec 2026:** the backend is now **Django 5 + Django REST Framework** (GeoDjango, Celery, Django Admin). See `docs/adr/0005-django-backend.md` and `docs/ARCHITECTURE.md`. The frontend rows below still apply.

| Layer | Choice | Why | Alternatives considered |
|---|---|---|---|
| Language | **TypeScript** end-to-end (Python only for ML later) | One language, shared types and validation between web and API; easy hiring in Dhaka | Django (strong admin) was considered. A custom review console is needed anyway, and shared types matter more. |
| Monorepo | **pnpm workspaces + Turborepo** | Shared packages, cached builds | Nx |
| Web app | **Next.js (App Router), React, SSR/ISR** | SEO for area/listing pages (G3), streaming, image optimisation | Remix, Astro + SPA |
| PWA | **Serwist** service worker, Web App Manifest, **TWA** for Play Store | Installable, offline drafts, Play Store presence | Capacitor |
| UI | **Tailwind CSS + shadcn/ui (Radix primitives)** in `packages/ui` | Accessible primitives; we own the code | MUI, Chakra |
| Forms/validation | **React Hook Form + Zod** (schemas shared with the API) | One schema both sides | Yup |
| Data fetching | **TanStack Query** + generated typed client | Caching, retries, offline | SWR |
| i18n | **next-intl**; `bn` default, `en` | ICU messages, plurals, number/date formatting | i18next |
| Maps | **MapLibre GL** + **Barikoi** (Bangladeshi geocoding/maps) or OSM tiles | Cheaper than Google Maps; better local address search (benchmark both) | Google Maps Platform |
| API | **NestJS** (modular monolith), REST + **OpenAPI** | Module structure fits §6.2; DI, guards, interceptors | Fastify bare, tRPC |
| ORM / SQL | **Drizzle ORM** + raw SQL where needed | SQL-first, good PostGIS support, typed | Prisma (weaker PostGIS) |
| Database | **PostgreSQL 16+** with **PostGIS, pg_trgm, pgvector** | Relational integrity for grants/ledgers, geo, fuzzy text, vectors in one engine | MySQL, Mongo (not suitable) |
| Cache / queues | **Redis** + **BullMQ** | Rate limits, sessions, presence, jobs | pg-boss (fewer moving parts, still an option) |
| Realtime | **Socket.IO** on NestJS gateway with Redis adapter | Reconnects, fallbacks on poor networks | Raw WS, Ably/Pusher (cost) |
| Search | **Postgres first**; **Typesense or Meilisearch** when load tests show a bottleneck (p. 22) | Avoid running a second datastore too early | OpenSearch (heavy) |
| Object storage | **S3-compatible** (Cloudflare R2 / DO Spaces / S3) | Private evidence bucket + public media via CDN | — |
| Images | **sharp** in workers (resize, WebP/AVIF, EXIF strip), pHash | Fast, cheap | Cloudinary (cost) |
| Auth | In-house `identity` module on proven primitives: **argon2id**, opaque session tokens in httpOnly cookies, OIDC for Google, TOTP/WebAuthn for staff. *Spike: evaluate Better Auth.* | Phone-OTP-first with local SMS; full control of data | Clerk/Auth0 (cost, data location), Keycloak (heavy) |
| SMS | Local aggregator (compare SSL Wireless, Alpha SMS, others), with a fallback provider | Cost per OTP, BD delivery rates | Twilio (expensive in BD) |
| Email | Amazon SES / Resend / Postmark | Transactional only | — |
| Push | Web Push (VAPID); FCM when native | — | OneSignal |
| WhatsApp | WhatsApp Business Platform (Phase 2) for reconfirm and alerts | Where owners actually are | — |
| Payments (Phase 3) | Licensed gateway: **SSLCommerz / bKash PGW / Nagad / ShurjoPay** (counsel + finance pick) | Per-campaign checkout, no stored balance | — |
| AI | AI Gateway → hosted LLM/vision APIs; **pgvector**; Python **FastAPI + LightGBM** later | §4 | Self-hosted LLMs (ops burden) |
| Analytics | **PostHog** (product analytics + feature flags + experiments) | Flags are needed for the pilot experiments (p. 41) | Amplitude + LaunchDarkly |
| Errors / APM | **Sentry** + **OpenTelemetry** → Grafana Cloud | — | Datadog (cost) |
| Logs | **pino** structured JSON with PII redaction | — | — |
| Infra as code | **Terraform** | Reproducible environments | Pulumi |
| Containers | **Docker** (multi-stage, distroless/alpine, non-root) | Portable across hosts | — |
| Hosting (pilot) | **DigitalOcean** (Singapore/Bangalore): App Platform or Droplets + Managed PostgreSQL + Managed Redis + Spaces; **Cloudflare** in front | Low cost, managed DB backups, simple | AWS (ap-south-1) when scale/compliance needs it; container + Terraform makes the move cheap |
| CI/CD | **GitHub Actions**, GHCR images | — | GitLab CI |
| Testing | Vitest, Testcontainers, Playwright, k6, axe-core | §17 | Jest, Cypress |

> **Data residency:** the Personal Data Protection Act 2026 may restrict where personal data is stored or transferred. Counsel must answer this *before* choosing the production region. If local storage is required, evidence and identity data can sit with a local provider while the rest stays in the cloud. The module boundaries in §6.2 make that split possible.

---

## 8. Database design

### 8.1 Conventions

- IDs: **UUIDv7** (time-ordered, index-friendly); public short codes for listings (e.g. `R-014`).
- Time: `timestamptz` everywhere, stored UTC, displayed Asia/Dhaka.
- Money: `bigint` in **poisha** (1/100 BDT); currency column where it can vary.
- Bilingual text: `name_bn`, `name_en` columns for reference data; user-written text stored as written + `lang` + cached translation.
- Soft delete only where history matters; hard delete + crypto-shredding for privacy erasure.
- Every table: `created_at`, `updated_at`; domain tables add `created_by`.
- Migrations: forward-only, **expand → migrate → contract** pattern, reviewed in PR, run as a separate CI/CD step before the app rolls out.

### 8.2 Core entities (first cut)

```mermaid
erDiagram
  USER ||--o{ AUTH_METHOD : has
  USER ||--o{ SESSION : has
  USER ||--o{ ROLE_PROFILE : "tenant / lister / staff"
  USER ||--o{ CONSENT : gives
  AREA ||--o{ BUILDING : contains
  BUILDING ||--o{ UNIT : contains
  UNIT ||--o{ LISTING_VERSION : "versions"
  UNIT ||--o{ AUTHORITY_GRANT : "who may list"
  AUTHORITY_GRANT }o--|| USER : grantee
  LISTING_VERSION ||--o{ MEDIA : has
  UNIT ||--o{ VERIFICATION_CASE : reviewed_by
  VERIFICATION_CASE ||--o{ CHECK_RESULT : "6 check types"
  VERIFICATION_CASE ||--o{ EVIDENCE_REF : "private files"
  UNIT ||--o{ AVAILABILITY_ATTESTATION : "dated confirms"
  UNIT ||--o{ ENQUIRY : receives
  ENQUIRY ||--|| CONVERSATION : opens
  CONVERSATION ||--o{ MESSAGE : contains
  UNIT ||--o{ REPORT : "reported in"
  REPORT }o--o| TRUST_CASE : escalates
  UNIT ||--o{ CAMPAIGN : promoted_by
  CAMPAIGN ||--o{ LEDGER_ENTRY : "immutable"
```

Key tables and notable columns:

| Table | Notable columns / constraints |
|---|---|
| `users` | `status`, `preferred_lang`, `identity_status` (none/pending/reviewed), `display_name` |
| `auth_methods` | `type` (phone/email/google), `identifier_normalised` **unique**, `verified_at` |
| `role_profiles` | `user_id`, `role` (tenant/lister/staff), staff `permissions[]` |
| `areas` | hierarchy, `geom` (polygon), `name_bn`, `name_en`, `synonyms[]` (GIN trigram index) |
| `buildings` | `area_id`, `private_address` (encrypted), `geom_exact` (private), `geom_public` (fuzzed, stable) |
| `units` | `building_id`, `category`, `floor`, `unit_label`, `current_version_id`, `review_status`, `availability_status`, `is_discoverable` (derived), `last_confirmed_at` |
| `listing_versions` | `unit_id`, `version`, `price_basis` (per seat/room/unit), `rent`, `service_charge`, `utilities_est`, `advance_months`, `available_from`, `attributes jsonb` (category-specific, validated by Zod schema per category), `description`, `status` |
| `authority_grants` | `unit_id`, `grantee_user_id`, `grant_type` (owner/representative/sublet), `scope`, `valid_from`, `valid_to`, `revoked_at`, `owner_contact_verified_at` |
| `verification_cases` / `check_results` | `check_type` (phone/identity/authority/property/details/availability), `decision`, `reason_code`, `reviewer_id`, `decided_at`, `qa_sampled` |
| `evidence_refs` | `object_key` (private bucket), `sha256`, `kind`, `retention_until`, access logged in `audit_log` |
| `availability_attestations` | `unit_id`, `version`, `status`, `channel` (app/sms-link/whatsapp/staff), `attested_by`, `at` |
| `enquiries` | `tenant_id`, `unit_id`, `listing_version_id` (what they saw), `first_reply_at`, `meaningful_reply` flag, **unique (tenant, unit) per 7-day window** enforced in service |
| `messages` | `conversation_id`, `client_msg_id` **unique per sender** (idempotent), `body`, `media_ref`; partition by month when large |
| `phone_reveals` | `tenant_id`, `unit_id`, `at`, consent snapshot |
| `reports`, `trust_cases`, `appeals` | case state machine, severity, owner, SLA timestamps |
| `campaigns`, `ledger_entries` | ledger is append-only; reversals are new entries |
| `audit_log` | append-only, actor, action, target, before/after hash, IP; partitioned monthly; no UPDATE/DELETE grants |
| `outbox` | `event_type`, `payload`, `published_at` |
| `ai_calls` | feature, model, tokens, cost, latency, outcome; no raw PII |

### 8.3 Indexing and performance

- Search: composite B-tree on `(is_discoverable, category, area_id, total_monthly)`; GiST on `geom_public`; GIN on `attributes` for common filter keys (or promote hot keys to columns).
- Text: GIN trigram on area synonyms and titles (Bangla and Latin).
- Keep `discoverable_units` lean; refresh incrementally in the same transaction as state changes.
- Connection pooling: **PgBouncer** (transaction mode).
- Scale path: vertical scaling → read replica for search/analytics → dedicated search engine → partition messages/audit. A single well-tuned Postgres comfortably serves Dhaka-scale traffic for a long time.

### 8.4 Backups and recovery

- Managed PITR (point-in-time recovery), 7–30 days.
- Nightly logical dump, encrypted, copied to a **different provider/account**.
- **Monthly restore drill** into an isolated environment, timed and logged (p. 29 release evidence).
- Object storage versioning on the evidence bucket; lifecycle rules for retention.

---

## 9. API design

- REST, versioned under `/v1`, documented with **OpenAPI 3.1** generated from code; typed TS client generated for web/admin.
- **Errors:** RFC 9457 `application/problem+json` with stable `code` values that distinguish *invalid input, lost authority, version changed, service unavailable, expired* (p. 24).
- **Idempotency-Key** header required on all POSTs that create or transition state.
- **Concurrency:** `expectedVersion` in body (or `If-Match`); `409 VERSION_CONFLICT` returns current state.
- **Pagination:** cursor-based.
- **AuthZ:** guard checks role + **resource policy** (does this user hold a valid grant on this unit?) on every endpoint; policy decisions unit-tested as a matrix.
- **Public serializers:** explicit DTO allowlists; a contract test fails the build if any public response contains a field outside the allowlist.
- **Rate limits:** per IP, per user, per phone number; stricter on OTP, enquiry and report endpoints.

Representative endpoints (from p. 24, extended):

```
POST   /v1/auth/otp/request            POST /v1/auth/otp/verify
POST   /v1/units                        POST /v1/units/{id}/versions
POST   /v1/units/{id}/submit            POST /v1/units/{id}/availability
POST   /v1/grants                       POST /v1/grants/{id}/owner-consent   (OTP to owner)
GET    /v1/search                       POST /v1/search/parse                (NL → filters)
GET    /v1/listings/{code}              POST /v1/enquiries
POST   /v1/conversations/{id}/messages  POST /v1/units/{id}/phone-reveal
POST   /v1/reports                      GET  /v1/me/saved, /v1/me/alerts
GET    /v1/a/{signedToken}              (one-tap SMS action landing)
POST   /v1/admin/cases/{id}/decision    (staff, step-up, audited)
```

---

## 10. Search, geo and ranking

### 10.1 Query flow

1. Parse input → filters (structured UI, or NL via F-AI1 → editable chips).
2. **Hard filters first** (category, area/radius, max *total* monthly, move-in date, tenant type, gender). Missing required values are **unknown**, not passed silently (p. 10). The UI offers "include listings with unknown utilities".
3. Rank the eligible set (§10.4).
4. Interleave clearly labelled sponsored slots only after organic relevance (Phase 3).
5. Re-check discoverability at contact time; if filled, show alternatives (p. 24).

### 10.2 Bilingual area matching

- `areas.synonyms`: Bangla, English, common misspellings and Banglish (রামপুরা, Rampura, Ramphura, rampura bazar…).
- Trigram similarity + exact synonym hit; ambiguous → "Did you mean…?".
- Landmarks (universities, hospitals, offices) as searchable POIs for commute and "near X".

### 10.3 Location privacy

- `geom_exact` is private and encrypted. `geom_public` = exact point + **deterministic offset** (seeded by unit ID, 150–300 m) and snapped inside the area polygon. It is stable, so repeated queries cannot be averaged to recover the exact point.
- Public map shows an area circle, never a pin on the house.
- Exact address shared only by an explicit lister action to a specific tenant (p. 11).

### 10.4 Ranking (Stage A, transparent rules)

`score = fit(soft preferences) × freshness_decay(hours since confirm) × lister_responsiveness × completeness × trust_layers`

Each card shows "why this matches" (e.g., "within budget · 18 min to campus · confirmed today"). Stage B replaces the weights with F-ML2, trained on *replied enquiries*.

### 10.5 SEO surfaces

- SSR pages: `/{lang}/rent/{area}/{category}` (e.g. `/bn/rent/rampura/shared-seat`), listing pages, Rent Index pages.
- `schema.org` structured data (`Accommodation`/`Offer`), `hreflang` bn/en, sitemaps per area, canonical URLs.
- Rented/hidden listings return a helpful "this unit is no longer available; here are similar ones" page (not a 404), with `noindex` after a grace period.

---

## 11. Messaging, contact and notifications

| Capability | MVP behaviour |
|---|---|
| Chat | Persist before ack; `client_msg_id` for retries; offline queue in the client; read receipts and presence **privacy-adjustable**; block/report immediately effective |
| Media in chat | Images only at MVP (video later), scanned and EXIF-stripped |
| Phone reveal | Lister opts in per unit; tenant taps "Show number" → logged; rate-limited to stop scraping |
| WhatsApp | Deep link `wa.me` with prefilled unit reference (no API cost) |
| In-app calling | Deferred (§3.2) |
| Notifications | In-app centre (durable), Web Push (opt-in), email (security/status), SMS (OTP, urgent, one-tap reconfirm). Dedupe by user+unit+version+purpose; quiet hours; max 3 stale reminders then stop (p. 18) |
| One-tap actions | Signed, single-use, expiring token per action (`confirm`, `rented`); landing page asks for one confirmation tap, never logs the user in |
| Templates | bn + en, versioned, reviewed by a native speaker |

---

## 12. Media pipeline

1. Client compresses (max 2048 px) and uploads directly to the **private** bucket via presigned URL (resumable for poor networks).
2. Worker: virus scan (ClamAV), type sniffing, EXIF/GPS strip, resize to WebP/AVIF variants, blur hash placeholder, pHash, F-AI3 checks.
3. Approved derivatives are copied to the **public** bucket behind the CDN. Originals and evidence never become public.
4. Evidence files: separate bucket, server-side encryption + application-level envelope encryption for identity documents, short-lived signed URLs for staff, every view written to `audit_log`.

---

## 13. Security and privacy

### 13.1 Baseline (must pass before the private beta)

- **Standard:** OWASP ASVS Level 2 checklist tracked in the repo; threat model (STRIDE) for auth, listing authority, evidence access, chat and payments.
- **Transport and headers:** HTTPS only, HSTS preload, strict CSP, `SameSite=Lax/Strict` cookies, CSRF tokens on cookie-auth mutations.
- **Authentication:** argon2id hashing; OTP 6 digits, 5-minute TTL, 5 attempts; session rotation on privilege change; revoke all sessions on recovery (p. 14); **staff must use TOTP/WebAuthn**; step-up for sensitive actions.
- **SMS pumping defence:** Cloudflare Turnstile on OTP request, per-number/per-IP/per-prefix limits, daily SMS spend cap with alerting.
- **Authorization:** deny by default; role + resource policies; policy matrix tests in CI; no self-approval of units a staff member acquired (p. 24).
- **Data protection:** field-level encryption for NID numbers, exact addresses, evidence keys; KMS-managed keys; secrets in a secret manager, never in git; gitleaks in CI.
- **Admin console:** separate subdomain, staff SSO + 2FA, optional IP allowlist, every action audited, least-privilege roles (super admin, verification, support, moderation, fraud, finance, ads, analytics; Q70).
- **Abuse controls:** rate limits, scraping detection on listing/phone endpoints, bot scoring, report queue SLAs.
- **Supply chain:** Renovate/Dependabot, `pnpm audit`, CodeQL, Trivy on images, pinned base images, SBOM on release.
- **Logging:** structured, PII-redacted; security events (login, recovery, role change, evidence view) to a separate retained stream.
- **Incident response:** named owner, severity matrix, runbooks for ID/address exposure, fraud wave and vendor outage (p. 28); breach notification route per counsel.
- **Before public launch:** external penetration test; restore drill; tabletop incident exercise.

### 13.2 Privacy engineering

- Data inventory per field (§5.2); retention jobs enforce deletion; backups expire within a documented window.
- Privacy requests (export/correct/delete) as a tracked case type.
- Analytics events carry pseudonymous IDs, coarse buckets, no free text (p. 40).
- AI processors only with counsel-approved terms; redaction layer in the AI Gateway (§4.3).
- Minors: adults only in the pilot until a minor policy is approved (p. 25).

---

## 14. UI/UX plan

> **Detailed design docs (supersede §14.3 where they differ):** [design/DESIGN_DIRECTION.md](design/DESIGN_DIRECTION.md) (brand, colour options A–D, type, shape, motion, mobile/web patterns, landing story) · [design/INSPIRATION_NOTES.md](design/INSPIRATION_NOTES.md) (competitor and reference teardown) · [design/RESOURCES.md](design/RESOURCES.md) (skills, libraries, icons, licences). Agents must follow the project skill `.claude/skills/rent-a-home-design/`.

### 14.1 Process

1. **Research** (§5.1) → personas, journey maps, top 10 pain points.
2. **Information architecture** + user flows for the 6 core tasks: search, evaluate a listing, enquire, list a unit (self + assisted), reconfirm/mark rented, staff review.
3. **Low-fi wireframes** (mobile first) → hallway tests.
4. **Design system** v1 (tokens + core components) in Figma and `packages/ui` in parallel.
5. **Hi-fi prototypes** → usability tests with ≥ 5 participants per core role, in Bangla (p. 38, Days 31–45).
6. **Handoff:** Figma Dev Mode + tokens exported to Tailwind config; every component has states (default, hover, focus, disabled, loading, error, empty, offline).
7. **Post-launch:** session replays (consented, masked), funnel analysis, quarterly usability rounds.

### 14.2 Information architecture

```
Public
  Home (search-first) · Search results (list ⇄ map) · Listing detail · Area pages · Lister profile
  Rent Index (later) · Help centre · Safety tips · About / Terms / Privacy
Auth
  Phone OTP · Google · Email · Recovery
Tenant workspace
  Saved · Messages · Alerts & saved searches · My requests (reverse listing, later) · Profile & verification · Settings
Lister workspace
  Units dashboard (filter: available/rented/hidden/pending) · Add unit wizard · Unit detail (edit, confirm, mark rented, QR board, share card)
  Enquiries · Performance · Authority & verification · Campaigns (later)
Admin console
  Queues: verification · reports · cases · appeals · privacy requests
  Users · Units · Grants · Audit log · Content (help/templates) · Ads & campaigns · Finance · Config & feature flags · Metrics
```

### 14.3 Design language

- **Feeling:** calm, honest, local. Not a flashy portal. Trust comes from specifics (dates, sources), whitespace and consistency.
- **Colour:** one trustworthy primary (deep blue, as in the proposal mock-ups) + a warm accent for actions; semantic colours for freshness (fresh / ageing / stale). All pairs ≥ 4.5:1 contrast. Dark mode in Phase 3.
- **Typography:** a family that handles both scripts well. Shortlist: **Noto Sans Bengali + Inter**, **Hind Siliguri**, **Anek Bangla**. Test conjunct rendering on low-end Android. Bangla line-height ≥ 1.6; self-host and subset fonts.
- **Numbers:** in `bn`: ৳৫,৮০০ with Bangla digits and **lakh grouping** (৳১,২০,০০০); in `en`: BDT 1,20,000 (lakh grouping kept, since locals read it that way; test in research).
- **Iconography:** Lucide (outline), plus custom icons for gas, generator/IPS, water, female-only, bachelor.
- **Motion:** minimal, respects `prefers-reduced-motion`.

### 14.4 Key screens and their critical details

| Screen | Must get right |
|---|---|
| **Home / search** | One search box that accepts NL; quick chips (Seat · Room · Flat · Female-only · ≤ ৳6k); recent searches; no carousel clutter |
| **Results** | Card: photo, **total monthly**, price basis, area, freshness pulse, evidence chips, key Dhaka attributes, "why it matches", save. Sticky filter bar; list default, map toggle |
| **Listing detail** | Gallery → true cost card → availability + freshness → facts by category → evidence panel with dates and "what this check means" → approximate map + commute → lister card (responsiveness) → Message / Show number / WhatsApp → report link |
| **Enquiry** | Suggested first questions per category ("Is the seat open for 1 Jan? Are meals included?") to drive *meaningful* replies |
| **Lister wizard** | 8 short steps (p. 15), progress, autosave, resume upload, "Help me fill this" (F-AI2), preview as renter, clear checklist of what review needs and why |
| **Lister dashboard** | Each unit shows status, last confirmed, next reminder, enquiries, one-tap Confirm / Rented |
| **QR board** | Print-ready A4/A3 PDF in Bangla, with area, type, QR, "verified & current" wording that is accurate |
| **Admin review** | Split view: submitted facts ↔ evidence viewer; AI pre-check panel (advisory); reason codes; keyboard shortcuts; SLA timer |

### 14.5 Dhaka-specific UX rules

- **Bangla first**, English one tap away; never mix scripts in one sentence of UI copy.
- **Low bandwidth:** skeletons, blur-up images, a "data saver" mode (no autoplay, smaller images), offline-tolerant drafts and chat.
- **Low digital literacy (owners):** large tap targets (≥ 48 px), short steps, icons with labels, voice-note help videos, assisted mode for field staff.
- **Phone culture:** contact options visible without hunting; explain why chat-first helps the owner (fewer junk calls).
- **Safety:** "Never pay advance before visiting" shown at contact time; female-only listings highlight lister verification.
- **Error copy** names the cause and the fix in plain Bangla (UX copy reviewed by a native writer).

### 14.6 Accessibility

WCAG 2.2 AA: keyboard paths, focus order, labels in both languages, screen-reader testing with TalkBack (Bangla voice), colour-independent status, axe-core in CI, manual audit before beta.

### 14.7 Performance budgets (enforced in CI with Lighthouse CI)

| Page | LCP (mid Android, 4G) | JS initial (gz) | CLS |
|---|---|---|---|
| Home, search results, listing | ≤ 2.5 s | ≤ 170 KB | ≤ 0.1 |
| Lister wizard | ≤ 3 s | ≤ 250 KB | ≤ 0.1 |

---

## 15. Frontend architecture

- **apps/web**: public (SSR/ISR, SEO) + tenant + lister workspaces (client-heavy routes). Route groups per surface; server components for data-heavy public pages; client components only where interactive.
- **apps/admin**: separate Next.js app on its own domain; never shares cookies with the public app.
- **packages/ui**: design system (tokens → Tailwind preset, components, Storybook with bn/en and RTL-safe checks, visual regression later).
- **packages/contracts**: Zod schemas, enums, generated OpenAPI client, shared by web, admin and api.
- **packages/i18n**: message catalogues, number/date/currency formatters (bn-BD, lakh grouping).
- **State:** server state in TanStack Query; local UI state in React; no global store unless needed.
- **Offline:** service worker caches the shell and recent results; IndexedDB for wizard drafts and the outgoing chat queue.
- **Feature flags:** PostHog flags read on server and client; every AI feature behind a flag.

---

## 16. DevOps: repo, CI/CD, environments, observability

### 16.1 Repository layout

```
rent-a-home/
  apps/
    web/          Next.js PWA (public + tenant + lister)
    admin/        Next.js staff console
    api/          NestJS modular monolith (HTTP + realtime gateway)
    worker/       NestJS standalone (BullMQ processors, schedulers)
  services/
    ml/           Python FastAPI + training jobs (Phase 3)
  packages/
    ui/  contracts/  i18n/  config/ (eslint, tsconfig, prettier)  testing/
  evals/          AI golden sets per feature
  infra/
    terraform/    environments: dev, staging, prod
    docker/       Dockerfiles, compose for local dev
  docs/
    MASTER_PLAN.md  adr/  prd/  runbooks/  api/  security/
  .github/
    workflows/  CODEOWNERS  PULL_REQUEST_TEMPLATE.md  ISSUE_TEMPLATE/
```

### 16.2 Git workflow

- GitHub organisation, private repo, branch protection on `main`: PR required, 1+ review (2 for `identity`, `authority`, `verification`, `commerce`), green CI, linear history, signed commits encouraged.
- **Trunk-based** with short-lived feature branches; Conventional Commits; release tags `vX.Y.Z` with changelog.
- CODEOWNERS for sensitive modules; PR template includes a security and privacy checklist.

### 16.3 Local development

`docker compose up` gives Postgres+PostGIS, Redis, MinIO (S3), Mailpit, a mock SMS provider. Seed script with **synthetic** data only (Bangla names, fake addresses). One command: `pnpm dev`.

### 16.4 CI/CD pipeline (GitHub Actions)

```mermaid
flowchart LR
  PR[Pull request] --> L[Lint · typecheck · format]
  L --> UT[Unit tests]
  UT --> IT[Integration tests<br/>Testcontainers Postgres/Redis]
  IT --> SEC[CodeQL · gitleaks · audit]
  SEC --> E2E[Playwright e2e<br/>bn + en, mobile, throttled]
  E2E --> EV[AI evals<br/>if prompts changed]
  EV --> LH[Lighthouse CI · axe]
  LH --> M{merge to main}
  M --> B[Build images · Trivy scan · SBOM · push GHCR]
  B --> MIG[Run DB migrations staging]
  MIG --> ST[Deploy staging + smoke tests]
  ST --> AP{Manual approval + tag}
  AP --> PMIG[Migrations prod expand-only]
  PMIG --> PR2[Deploy prod rolling/blue-green]
  PR2 --> SM[Smoke + synthetic checks · auto-rollback on failure]
```

### 16.5 Environments

| Env | Purpose | Data |
|---|---|---|
| local | Development | Synthetic seed |
| dev / preview | Per-PR previews for web (later) | Synthetic |
| staging | Production-like; usability tests; load tests | Synthetic + anonymised copies only if counsel approves |
| production | Real users | Real; access restricted and audited |

Separate cloud accounts/projects for staging and production; separate secrets; production DB not reachable from developer laptops (bastion + audit if ever needed).

### 16.6 Observability

- **Errors:** Sentry (web, admin, api, worker) with release tracking and PII scrubbing.
- **Metrics/traces:** OpenTelemetry → Grafana: API latency p50/p95/p99, error rate, queue depth/age, failed expiry jobs, OTP delivery rate, vendor health, AI cost/latency, DB health.
- **Business dashboard (weekly review, p. 46):** active units, freshness %, choice coverage, qualified connections, reply rate in 24 h, stale audit, verification backlog age, cost per active unit.
- **Alerting:** on-call rotation (even if it's 2 people), escalation policy, status page for users.
- **Uptime:** external synthetic checks on search, listing page, OTP request.

### 16.7 Cost estimate (pilot, *assumption, get quotes*)

| Item | Monthly (USD) |
|---|---|
| App hosting (2–3 small containers/droplets) | 40–80 |
| Managed Postgres (with standby later) | 30–60 |
| Managed Redis | 15–30 |
| Object storage + CDN | 5–20 |
| Cloudflare (free → Pro) | 0–25 |
| Sentry / Grafana / PostHog | 0–50 (free tiers at pilot scale) |
| SMS (OTP + reminders) | depends on volume; cap it |
| AI APIs | capped per feature; small at pilot scale |
| **Total infra excl. SMS/AI** | **≈ 100–250** |

---

## 17. Quality and testing

| Layer | Tooling | What it guarantees |
|---|---|---|
| Unit | Vitest | Domain logic, state machines, price/total calculations, formatters (Bangla digits, lakh) |
| Policy matrix | Vitest table tests | Every role × action × resource state → allow/deny |
| Integration | Testcontainers (Postgres, Redis) | Repositories, migrations, outbox, idempotency, concurrency (two writers) |
| Contract | OpenAPI diff + public DTO allowlist test | No breaking changes; **no private field leaks** |
| E2E | Playwright | 6 core journeys in bn + en, mobile viewport, network throttling, offline resume |
| AI evals | Custom runner over `evals/` | NL parse accuracy, extraction accuracy, false-flag rates |
| Load | k6 | Search p95, chat throughput, reminder burst at 9 am |
| Security | ZAP baseline in CI, external pen-test before launch | OWASP top risks |
| Accessibility | axe-core + manual TalkBack | WCAG 2.2 AA core tasks |
| Device lab | 3 real low/mid Android phones | Real performance and font rendering |

Definition of Done for any story: acceptance criteria pass, tests added, bn + en strings, analytics events added, a11y checked, docs/ADR updated, reviewed, deployed to staging.

---

## 18. Team and budget reality check

### 18.1 Minimum team for an industry-grade MVP

| Role | FTE | Notes |
|---|---|---|
| Tech lead / senior full-stack (owns architecture, security, DevOps) | 1 | Non-negotiable |
| Full-stack engineers | 2 | One leaning frontend/PWA, one backend/data |
| Product designer (UX research + UI) | 1 | Bangla-native |
| QA (manual + automation) | 0.5 | Or shared by engineers early |
| Product manager / founder | 1 | Owns gates and weekly review |
| Field acquisition | 2 | Per proposal |
| Verification reviewer / support | 1–2 | Per capacity model (p. 27) |
| Legal counsel, accountant | Retainer | §20 |
| ML engineer | 0 → 1 in Phase 3 | Stage A AI is handled by the backend engineer through the AI Gateway |

### 18.2 Budget implication

The proposal allocates **BDT 200,000** for product, design and engineering over 90 days (p. 36).

- **If the founders are the engineers and designer** (sweat equity), that figure can cover tools, hosting and some freelance design. It is workable.
- **If the team is hired**, 3 engineers + 1 designer for ~5 months at Dhaka market rates is likely **several times** that figure (*assumption; collect 3 salary benchmarks before the pitch*).

**Action:** the founders must state which case applies (§22) before any funding request is written.

---

## 19. Roadmap

Timeline assumes the minimum team in §18.1 starts in Week 1. The 30-day concierge study runs **in parallel**, so real supply evidence exists before the software is ready.

| Phase | Weeks | Goal | Key deliverables | Exit gate |
|---|---|---|---|---|
| **0. Foundation** | 1–4 | Know exactly what to build; production-grade skeleton | Research synthesis, teardown, PRD v1, ERD, ADRs, threat model, design system v0, monorepo + CI/CD + staging live, auth + geo seed; **concierge study** with 15–20 permissioned units | Founder sign-off on MVP scope; staging deploys from CI |
| **1. MVP build** | 5–12 | Closed-pilot product | All Must features (§3.3); admin console; instrumentation; security baseline; usability tests in Weeks 9–10 | Core journeys pass e2e; ASVS L2 checklist; restore drill done |
| **2. Closed pilot / private beta** | 13–16 | Real renters contact real units in one catchment | Invite-only, field acquisition, weekly review, fix loop; Should features as capacity allows (NL search, assistant, QR board, share cards) | Data flowing for all p. 39 gates |
| **3. Limited public in catchment** | 17–20 | Prove liquidity | Open to public in the area, SEO pages, alerts, first advertiser price test | **Pilot gates:** 50 active units, 60% choice coverage, 70% meaningful replies, ≤ 10% stale, ≤ 2-day verification |
| **4. Validate in slices** | 21–32 | Retention + intelligence | Reviews, visit slots, reverse listing, price bands, Stage B ML (ranking, reply likelihood, vacancy survival), Play Store TWA, WhatsApp reconfirm, pen-test | Week-2 retention and repeat owner activation trending up |
| **5. Monetise + replicate** | 33–52 | Revenue + second area | Sponsorship, Boost via licensed gateway, mess-operator tools, Rent Index, second catchment | 12-month replication milestone (p. 39) |
| **6. Scale** | 52+ | City-wide | Native apps if justified, dedicated search engine, home services, traffic-aware commute | 24-month commercial milestone (p. 39) |

---

## 20. Legal and compliance workstream

Runs alongside engineering; features that depend on an answer stay behind a flag until it arrives.

| Question for counsel | Blocks |
|---|---|
| PDPA 2026: applicability, legal basis, cross-border transfer, data localisation, processor terms | Production hosting region, AI vendors |
| Cybersecurity law duties (incident reporting, preservation) | Incident runbook |
| House Rent Control Act 1991: platform role; sublet/representative permissions; competing ownership claims | Authority evidence matrix |
| Consumer Rights Protection Act 2009 + Digital Commerce Guidelines 2021: listing, ads, complaint and refund duties | Ads, Boost |
| Payment & Settlement System Act 2024: is any balance regulated? merchant setup, VAT/BIN, TIN, trade licence | Commerce module |
| Acceptable identity evidence (NID, birth certificate); whether a commercial NID verification route (e.g. through the Election Commission's verification partners) is permitted for us | Identity check |
| Terms, privacy/cookie policy, listing/authority policy, conduct, reviews, appeals, ad policy | Public launch |

Company formation, IP assignment from all contributors (including freelancers), and trademark/domain clearance come **before** the investor conversation (p. 44).

---

## 21. Risk register

| Risk | Likelihood | Impact | Mitigation | Owner |
|---|---|---|---|---|
| Owners won't list or reconfirm | High | High | Assisted listing, SMS one-tap, QR board value, adaptive cadence | Field lead |
| Thin demand in one area | Medium | High | Campus partnerships, Facebook share cards, SEO area pages, reverse listing | Founder |
| Ad revenue too small (G1) | High | High | Test mess-operator tools and premium QR boards early; keep burn low | Founder |
| Fraud/scam wave damages trust | Medium | High | Human review, F-AI4/F-AI6 flags, fast case handling, scam shield | Trust lead |
| Data leak (ID/address) | Low | Critical | §13, encryption, allowlists, audits, pen-test | Tech lead |
| SMS cost blow-up / OTP abuse | Medium | Medium | Turnstile, limits, caps, alerts | Tech lead |
| AI wrong or costly | Medium | Medium | Evals, fallbacks, budgets, human decisions | Tech lead |
| Regulatory change (PDPA, payments) | Medium | Medium | Counsel retainer, feature flags, modular boundaries | Founder |
| Key-person dependency | Medium | High | Docs, ADRs, runbooks, 2-person review on sensitive modules | Tech lead |
| Competitor copies features | Medium | Low | Moat is operations + data (freshness, verified rent data), not features | Founder |

---

## 22. Open decisions for the founders

1. **Team model:** are the founders building it themselves, or hiring? (Changes budget and timeline by multiples.)
2. **First catchment:** Rampura, Banasree or Dhanmondi, after the comparative field week.
3. **Brand name and domain** (and trademark check).
4. **Company entity**, cap table, IP assignment.
5. **Approve "cut/defer" list** in §3.2 (especially wallet and in-app calling).
6. **Approve hosting provider** for the pilot (DigitalOcean + Cloudflare proposed), subject to counsel's data-residency answer.
7. **AI vendor policy:** which data classes may ever leave our systems for an AI processor.
8. **Reconfirmation default** (2–3 days per blueprint vs adaptive per category).
9. **Review eligibility rule** for one-party claims (p. 21).
10. **Funding ask:** full 90-day pilot vs 30-day concierge first.

---

## 23. Next 14 days

| Day | Action |
|---|---|
| 1–2 | Founders answer §22 items 1, 4, 10. Create GitHub org + repo; add this plan; open ADR-001 (modular monolith), ADR-002 (TypeScript stack), ADR-003 (Postgres+PostGIS). |
| 1–5 | Recruit interview participants (renters incl. failed searchers; owners incl. refusers). Draft the interview guide. |
| 3–5 | Scaffold monorepo, Docker compose, CI (lint/type/test), staging environment; geo seed for the three candidate areas. |
| 3–7 | Competitor teardown using the §5.3 script. |
| 5–10 | Comparative field week in the 3 candidate areas (p. 8): count To-Let boards, mess density, price bands. |
| 6–12 | Interviews (first 15 renters, 10 owners); synthesis as you go. |
| 8–14 | Low-fi wireframes for the 6 core tasks; design tokens v0; ERD review; threat model workshop. |
| 10–14 | Legal intake meeting with counsel (§20). Pick the catchment. Freeze the MVP PRD v1. |

---

*Owner of this document: Product lead. Update it at the end of every phase; record significant changes as ADRs.*
