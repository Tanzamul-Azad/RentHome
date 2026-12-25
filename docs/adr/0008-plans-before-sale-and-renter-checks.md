# ADR 0008: Show plans before they are on sale, and dated checks for renters

Date: 13 Dec 2026 · Status: accepted; the plans and prices are replaced by ADR 0019 · Founder decision

**Context:**
- The founder wants:
  - the landing to show pricing in an advertising style;
  - owners to see paid extras, such as boosting a post;
  - people who want to be verified users to have a path.
- The master plan keeps the core free and leaves Boost and sponsorship for Phase 5, through a licensed payment gateway. No prices are set.
- Until now, the plan verified listings only, never renters.

**Decision:**
- **Plans.** The landing's `#pricing` section and the owner dashboard show three plans: "Free" for renters, "Free" for owners, and **Owner Pro**, marked "Coming soon" with "Price announced at launch".
  - Owner Pro lists four extras:
    - a boost to the top of the place's area;
    - a printed To-Let board with a QR code;
    - a fair-rent guide;
    - tools for several places and mess.
  - No price is shown or invented. The only action is "Tell me when it opens", which the dashboard demo keeps in this browser until accounts exist.
- **Boost stays honest.** A boosted place always carries a "Sponsored" label, separate from its trust chips, and still needs a fresh confirmation. This repeats the trust rule in REQUIREMENTS §4.
- **Renter checks.** A renter account can earn dated chips: "Phone checked · date" (from OTP sign-in) and "ID checked · date". The ID check is a later staff check.
  - Owners see these chips when the renter messages them.
  - The ID image and number are never shown to anyone outside review, and a bare "Verified" badge is never shown.

**Consequences:**
- Selling Boost later needs:
  - the `commerce` module;
  - a licensed gateway;
  - Digital Commerce Guidelines compliance (MASTER_PLAN §20);
  - a ranking rule that places sponsored slots only after organic relevance.
- Renter ID checks need:
  - a document upload with the same privacy handling as listing documents;
  - a reviewer queue;
  - retention rules.

  Until both exist, the landing marks renter verification as an example.
