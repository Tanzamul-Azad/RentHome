# ADR 0019: Renters pay nothing, owners pay once for each place

Date: 26 Dec 2026 · Status: accepted · Replaces the "no price is shown" part of ADR 0008

**Context:** the founder wants prices on the site before launch, thinks listing should not be free for owners, and left the numbers to us. Our cost for a place is one visit.

**Decision**

- **Renters: free, always.** They are why owners come.
- **Owners: ৳299, once for each place.** It stays up until it is rented. No commission, no monthly fee. They pay after our visit, when the place is ready to go live; a place we turn down costs nothing.
- **Owner Pro: ৳999 a month**, for several places or a mess: the marked top spot, a printed board we hang, one page for all places. Still "Coming soon".
- **Until launch listing is free.** There is no payment gateway yet, so nothing on the site asks for money, and every price stands beside "Free until launch". Places listed before launch are never billed later.

**Why one payment:** an owner with one room does not want a subscription, and a share of the rent would make us a broker, which is what we promise not to be. ৳299 is small beside any month's rent and easy to send by bKash or Nagad.

**Consequences**

- The numbers live in `packages/contracts/src/price.ts`. A web test checks that every text naming a price agrees.
- Taking the money needs a licensed gateway, a receipt and a refund path: a decision of its own before launch.
- The terms say the same (`site.*.json`, section "What it costs").
