# Search results

**Job:** show which places are vacant right now and what each one really costs, so a renter can shortlist 2–3 places in a minute.

**Users:**
- Rafi, a student looking for a seat or mess under ৳6,000.
- Nusrat, a student who needs a female-only seat.
- A young job holder looking for a room.

**Route:** `/[lang]/search?type=&max=&gender=&has=&sort=`. Every filter lives in the URL, so a search can be shared and the list renders on the server with no client JavaScript.

## Sections, in the order users ask

| # | Section | User question it answers | Pattern chosen | References |
|---|---|---|---|---|
| 1 | Top bar | Where am I, and can I change language? | Slim bar: wordmark, a compact search summary pill (area · type · budget), "List your place", bn/en switch | Airbnb results header (pill summary); Krakow rentals (Dribbble) |
| 2 | Filter row | Can I narrow this to what I need? | **Type segmented control** (Seat / Room / Mess / Flat) followed by chips: budget steps, "Women only", "Gas line", "IPS", "Lift". **Active chips are outlined in navy; inactive ones are filled with the tint.** Sort sits at the far right. | Krakow rentals (outlined active chips); Bikroy (BDT price buckets are familiar, so budget steps are in taka); Dribbble "real estate map listing" (Zenork: filters above the list) |
| 3 | Results header | How many are actually free, and how fresh? | Big, light count ("১২টি জায়গা এখন খালি" / "12 places vacant now"), then one line saying how recent the oldest confirmation in the list is. A plain sentence, not a stat card. | Dribbble "real estate map listing" (Nasim: big light "34 listings" header) |
| 4 | Result list | Is it real, current, and what does it cost? | **Horizontal card**: photo left (4:3); right side has freshness first, then the **true monthly total** (large, light, tabular) with its breakdown line (rent + service + utilities, unknown parts marked "unknown"), the move-in cash, then evidence chips with check names and dates, and Dhaka-reality icons (gas, IPS, lift, women only). A 1 px border change on hover, no scale. | Zillow / Idealista list rows; prototype rooms deck (freshness tag, evidence chips); MASTER_PLAN N2, N3 |
| 5 | Map | Where roughly, and how far from campus or work? | MapLibre on the right (40%), sticky. **Approximate area circles only, never pins at a building.** Each circle shows the lowest total in that block. Hovering a card highlights its block; clicking a block highlights its cards. | Krakow rentals (one accent for price and map), Opendoor (price markers), DESIGN_DIRECTION §5 (list + map split 60/40) |
| 6 | Sample notice | Is this real data? | While data comes from fixtures, a small, quiet line says the listings are samples for design review. It is removed when the API is connected. | House rule: never pass sample data off as real |

## Bold moment

The **true monthly total** on every card: a large, light number with the breakdown line right under it. Competitors show "Negotiable" or the rent alone. This number is what sets the page apart, so nothing else on the card competes with it: no gradient, no badge colour, no animation.

## States

- **Default:** list plus map.
- **Loading:** card skeletons with the same geometry (no layout shift); the map area shows a calm tint until tiles load.
- **Empty:** says which filter removed everything and offers a one-tap link that drops the most restrictive filter.
- **Error:** a plain-language line and a retry link.
- **Offline:** the page keeps the last HTML; the map shows "Map needs a connection".
- **Unknown values:** "Utilities unknown" is shown inside the breakdown line and never silently dropped. The total is then labelled "from ৳…".

## Phone (by the phone agent)

Below 768 px (checked at 390×844 and 360×780, bn and en); 768 keeps the chip row and the horizontal card, and gets the Map pill.

- **Gutters and header:** 16 px gutters and a 56 px header below 768 (24 px and 64 px from 768 up).
- **Filter rows:**
  - Row 1 is the type segmented control, full width with equal segments. It scrolls sideways only if a label ever outgrows it.
  - Row 2 has a **Filters** button on the left, outlined in navy with a count badge when filters are on (screen readers hear "Filters, 2 on"). On the right is a compact **sort** menu: an icon stands in for "Sort:", which stays for screen readers. It is the same native `<details>` menu as on desktop, with no JS.
- **Filter sheet:**
  - A native modal `<dialog>` that slides up (transform only, 320 ms; instant under reduced motion).
  - The page behind does not scroll and is inert, so focus stays in the sheet.
  - Escape, the backdrop and the close button all close it, and focus returns to the Filters button.
  - Area and budget are radio chips, and "Must have" holds women only plus gas line, IPS and lift. All are 44 px chips with a visible focus ring.
  - The sticky footer has "Clear all" and **"Show N places"**. The sheet holds its choices in client state and navigates once on Show.
- **How N is counted:**
  - The server sends one small facet per listing of the current type: area, monthly total, women-only and features. Nothing in it identifies a place.
  - The sheet counts matches with the same rules as the server (`facet-count.ts` mirrors `data.ts`). N is exact for the fixtures, and the list after navigation shows the same number.
  - Once the API exists, this becomes a count endpoint.
- **Card:**
  - Single column with the photo on top (4:3) and the freshness chip on it. The body follows below in the same order.
  - The true monthly total stays the large, light number with the breakdown right under it.
- **Map:**
  - A floating **Map** pill sits at the bottom centre: 48 px tall, above the safe area, shown below 1024 px only when there are results.
  - It opens the map full screen in a modal dialog, and MapLibre loads only on the first open. A **Close map** pill sits at the same spot, raised above the attribution line.
  - Choosing a block closes the map, jumps the list to that block's card and outlines the card in navy.
  - On touch screens the zoom buttons are 44 px.
- **List end:** the list ends with 112 px of bottom padding below 1024 px, so the last card clears the pill.
- **Fold framing:**
  - At 390×844 the heading, freshness line, sample notice, the whole first photo and the card's total show above the pill.
  - At 360×780 the two-line heading pushes the total under the pill. A 2rem heading below 768 would fix this; that is noted for the desktop owner.

## Review

To be filled after the build:
- widths checked: 390, 768, 1024 and 1440, in bn and en;
- the checklist in `.claude/skills/rent-a-home-design/references/review-checklist.md`;
- Lighthouse and axe results.
