# Inspiration notes: competitors and reference products

> Observed 10 Dec 2026 in a desktop browser at 1280×800. Sites change; re-check before quoting anything in public.
> Rule for the team: **borrow patterns, never copy code, copy, photos or a signature effect.**

---

## 1. Bangladesh competitors

### 1.1 THE TOLET (thetolet.com)

| Aspect | What we saw |
|---|---|
| **First impression** | A full-screen promo popup opens on load ("Order Home", app download). Behind it is a **dark theme** with a Bangla banner hero: a woman holding a phone, a Dhaka skyline, and the large Bangla slogan "সহজেই বাসা ভাড়া দিন". It reads as an advertisement more than a product. |
| **Navigation** | Two rows. The top row has logo, Add Property, Order Home, Login. The second row has Home, Property list, Profile, Saved, Earn Money, Article, Career. Below them is a centred row of category pills (Family / Bachelor / Office / Sublet / Hostel / Shop) with line icons. Floating circular quick-action buttons sit on the right edge. |
| **Home layout** | Services cards, then a **dense 6-column grid** of small photo cards. Each card shows type title in blue, area, Bed/Bath, rent, and a **month badge** ("January" = available from). Next is a large blue "Order Home Service" band: we find it for you in 7 days for ৳1,000, with a refund policy. Then **public tenant requests** ("Looking for Family Room", need-from month, budget) as black text tiles, then recently published, grouped by category. |
| **Listing card** | Photo or a black placeholder tile with the text "Bachelor Room Rent: Negotiable". Many cards show **"Rent: Negotiable"**. Information density is high and visual hierarchy is weak. |
| **Category page** | Breadcrumb and a grid. **No filter sidebar** is visible. |
| **Detail page** | Single centred column of stacked dark cards: image carousel → basic info (bed, bath, **Gender: Male only**) → availability date → an **"Available" green tag** → **contact locked behind login** → location (division / district / thana / sub-area; the short address is marked "Locked information") → free-text Bangla summary, where utilities and price are written in prose → price. |
| **Icons / imagery** | Generic line icons. Mixed-quality phone photos. Banner art is ad-style. |
| **Takeaways** | ✅ They already prove demand for: gender and bachelor categories, tenant requests (reverse listing), an available-from month, and a paid "find it for me" concierge. ❌ Weak points we beat: popup on entry, dark and dense UI, "Negotiable" prices, unstructured costs in prose, no freshness signal beyond "Available", contact gated by login. |

### 1.2 Bikroy (bikroy.com, property / rent)

| Aspect | What we saw |
|---|---|
| **First impression** | Classifieds utility. Green top bar with search and a big orange **SELL** button. |
| **Layout** | Classic 3-column classifieds layout. The **left filter sidebar** has counts per option (property type, location, price radio buckets "Under 25K – 225 ads"). Above results sit **price bucket chips** (< BDT 50K, 50K–83K, > 1.3L) and **illustrated property-type tiles** (Apartment, House, Duplex, Bachelor, Mini Flat, Shared Apartment). |
| **Signals** | Pills for "Trusted real estate agent" and **"Price trends"**: they already show price trends, so our Rent Index must be *verified* to be different. Cards carry an "8+ years on Bikroy" membership badge. Prices use **lakh shorthand** ("BDT 1,20,000", "1.3 L"). |
| **Cards** | Price first in **green bold**, title, short description, area pin. Some cards are highlighted with a coloured border (paid promotion). |
| **Takeaways** | ✅ Filter counts, price buckets and lakh notation are familiar to BD users, so keep them. ❌ Generic classifieds look, no availability or freshness, and paid highlight borders confuse trust. |

### 1.3 Property64 (property64.com)

| Aspect | What we saw |
|---|---|
| **First impression** | The cleanest local site. Light theme with a faint blue line-drawing of a city. Small tracked eyebrow "BANGLADESH PROPERTY MARKETPLACE", then the centred H1 "Find Properties for Sale & Rent", a For Sale / For Rent toggle and a pill search (Property Type + location + Search). |
| **Trust** | "We are featured in" press logos (Daily Sun, Daily Observer, News24, Kaler Kantho) directly under the search. |
| **Layout** | Horizontal **rows by category** with "View all": latest apartments for sale, lands, rent, commercial. |
| **Cards** | Photo, price ("BDT 16,000 /mo" or **"Call for Price"**), Bangla/English mixed title, area, beds/baths, **"From: 1 Jan 2027"**, "For family", lister avatar and name, relative time ("5 hours ago"). |
| **Other** | EN/বাংলা toggle in the header, an "Add Property FREE" button, chat and notification icons. Smart Request (tenant posts a need, matching sellers are notified) per press coverage. |
| **Takeaways** | ✅ Availability date and "for family" on cards, lister identity on cards, a language toggle in the header, press logos as trust. ❌ It looks like a template: centred hero, tracked eyebrow, generic blue, and sale/land content dilutes rental focus. "Call for Price" is still common. |

### 1.4 Rents (rents.com.bd)

| Aspect | What we saw |
|---|---|
| **First impression** | Teal brand. Full-bleed aerial Dhaka photo with a teal overlay, and almost nothing else above the fold. Sections below were **blank while lazy content loaded** (slow). There is a WhatsApp "Need help? Chat with us" floating button. |
| **Takeaways** | ✅ WhatsApp as the primary help channel matches local behaviour. ❌ Heavy hero with no search above the fold and slow, empty sections. This is exactly what to avoid on Bangladeshi mobile networks. |

### 1.5 Local summary: the gap we fill

| Need | THE TOLET | Bikroy | Property64 | **Us** |
|---|---|---|---|---|
| Price always stated | ✗ "Negotiable" | ✓ | ✗ "Call for price" | **✓ required + true total** |
| Freshness / last confirmed | "Available" tag | ✗ | relative post time | **✓ "Confirmed 6 h ago"** |
| Who checked what | generic | agent badge | ✗ | **✓ dated evidence chips** |
| Bachelor / gender | ✓ | partial | "for family" | **✓ + female-only seats** |
| Contact without friction | login wall | phone | phone/WA/chat | **chat + logged phone reveal + WA** |
| Visual quality | low | low | medium | **high, Bangla-first** |

---

## 2. Global reference products

### 2.1 Airbnb (airbnb.com)

- **First impression:** **no marketing hero**. The search pill and real inventory are the first screen. Category tabs use small **3D-rendered icons** (All / Homes / Hotels / Experiences / Services), so the icons themselves carry the brand personality.
- **Search pill:** Where / When / Who segments and a round brand-coloured search button.
- **Rows:** contextual carousels ("Available next month in Colombo", "Popular homes in Kuala Lumpur") with arrow controls.
- **Cards:** square photo with rounded corners, heart on the photo, "Guest favorite" badge, a 2-line meta (place, price for nights, rating).
- **Borrow:** search-first home; contextual rows ("Seats available from January near BUET"); a badge that means something specific; a custom icon family as the brand signature. **Don't borrow:** the generic marketplace grid without our trust layer.

### 2.2 NoBroker (nobroker.in): closest market analogue

- **First impression:** centred white page. Buy / **Rent** / Commercial tabs, city dropdown + "Search up to 3 localities", and a **Full House / PG-Hostel / Flatmates** radio row: the same segmentation as our seat, room and mess niche.
- **Owner CTA:** "Are you a Property Owner? Post Free Property Ad" directly under search.
- **Services strip** with small "New" / "Lowest Price" ribbons: Packers & Movers, Pay Tuition Fee, Rental Agreement, Painting & Cleaning. This is their adjacent-services revenue engine.
- **Value props** use 4 line illustrations: Avoid brokers, Free listing (also via **WhatsApp**), Shortlist without visit, Rental agreement.
- **Social proof:** YouTube video testimonials and review cards.
- **Borrow:** PG/flatmate segmentation up front, owner CTA under search, listing via WhatsApp, and services later as revenue. **Avoid:** cluttered promo bands and loan upsells.

### 2.3 SpareRoom (spareroom.co.uk): room and flatshare specialist

- **First impression:** a large real-people photo (flatmates laughing). The H1 "The UK's Number 1 Flatshare Site" is followed by a **live inventory count** ("118,134 rooms… available now").
- **Search tabs:** Rooms / Flatmates / Buddy ups.
- **Commute-first discovery:** "Search by commute time, travel zone, tube line" plus a "Where to live" wizard. This validates our commute feature (N5).
- **Borrow:** real-people photography, live honest counts (only once we have real numbers), and commute search. **Avoid:** cookie-wall heaviness and a dated UI.

### 2.4 Others to study (not toured this session; review in Mobbin / live)

| Product | Study for |
|---|---|
| **Zillow / Rightmove / Idealista** | Map + list split view, filter drawers, saved-search alerts |
| **Housing.com (India)** | Locality insights pages, Hindi/English handling |
| **Wise** | Trust through transparency: fees shown up front. Model for our "true cost card". |
| **Revolut / Monzo** | Friendly fintech trust, clear status timelines, notification design |
| **Linear** | Calm product UI, keyboard-first admin, precise spacing. Model for our **admin console**. |
| **Stripe Dashboard** | Data-dense but readable tables and charts. Model for the **lister dashboard**. |
| **Vercel / Arc / Raycast** | Landing-page craft: one strong moment, restrained motion |
| **Duolingo** | Onboarding with personality, low-literacy friendly flows |

---

## 3. Patterns to adopt (decision list)

1. **Search-first home.** The search box is usable above the fold on 390 px mobile; the brand moment surrounds it and does not replace it.
2. **Segment tabs at the search:** সিট / রুম / মেস / ফ্ল্যাট (Seat / Room / Mess / Flat), with female-only and bachelor-allowed as quick chips.
3. **Contextual rows** on home: "জানুয়ারি থেকে খালি · রামপুরা" ("Vacant from January · Rampura"), "Confirmed today", "Under ৳6,000".
4. **Card anatomy (fixed order):** photo → total monthly (big) + price basis → area + commute → freshness pulse → 2–3 evidence chips → Dhaka attributes (max 3) → save.
5. **Lakh grouping and price buckets** that BD users already know.
6. **Owner CTA under search** ("বাসা খালি? ফ্রিতে দিন" / "Have a vacancy? List it free"), plus a listing path via WhatsApp/SMS.
7. **WhatsApp help** as the floating support entry. It is the one floating element we allow.
8. **Live honest counts** only from real data ("৪৭টি ইউনিট আজ কনফার্ম হয়েছে" / "47 units confirmed today").
9. **Commute search** (SpareRoom) and **reverse listing** (THE TOLET / Property64), done better: anonymised and matched.
10. **Custom icon family** for Dhaka attributes (gas line, IPS, water, female-only) as a brand signature, as Airbnb does with its category icons.

## 4. Anti-patterns we saw (never do)

- Popup or interstitial on first load (THE TOLET).
- "Negotiable" / "Call for price" (THE TOLET, Property64). Price is required.
- Dark, dense, 6-column photo grids with weak hierarchy (THE TOLET).
- Contact locked behind login before the user has seen value (THE TOLET). Gate only the phone reveal, after a light sign-in.
- A hero with no search above the fold and lazy sections that render blank (Rents).
- Paid-highlight borders that look like trust signals (Bikroy).
- Centred-template hero with a tracked caps eyebrow and a generic blue (Property64).
- Promo bands for loans and unrelated services in the main flow (NoBroker).

---

## 5. Founder reference board (Dec 2026)

References the founder picked from Pinterest, Dribbble and Design Monks' Facebook posts. The Pinterest and Facebook pages need a login, so only what shows without one was seen: the pin titles, the video poster frames, and frames of the Design Monks reels. The five screenshots were studied in full.

| Reference | What it does | What we take |
|---|---|---|
| **La Maison** (real estate landing) | Split hero on pale sky blue. The building photo leaves the frame at the top-right edge. The search card **sits across the hero's bottom edge**. In the next section, a black band starts halfway down the listing cards, so the cards **sit across the light/dark boundary**. Stats row (1200+) under the headline, big quote mark in the testimonial, "Explore All →" link. | Elements that cross section boundaries (search card, cards over a colour band). An image that bleeds off the edge. A text link with an arrow instead of a second button. Stats only with live numbers. |
| **Aureo** (luxury homes) | Centred headline on a deep sky gradient. A white building rises from the bottom, and its base **fades into the white page** (gradient mask). Next section: text and two small rounded thumbnails on the left, a large cut-out house bleeding off the right edge. Cards with large radius (~24 px) on sky gradients. | **Sky-to-white fade masks** that merge photo and page. Cut-out architecture as the hero object. Asymmetric text-versus-object composition. |
| **Ferro** (builder poster) | Sky blue fading to a warm haze. The house turns from a **pencil line drawing into a photo** from left to right. Headline has one script word inside a **maroon pill** ("the"), and highlight chips on words ("Drawing", "Dream"). The bottom darkens for legible text. | **Drawing-to-reality transition** as a story device. **Highlighted words in the headline.** Maroon highlight on navy/sky (matches Option E). |
| **Orbix / Aurex Living** (property dashboard) | Warm light-grey canvas, everything inside one big rounded shell (~28 px). **Top pill nav** with a solid black active pill; search, bell and settings as **circular icon buttons**. A **cut-out house sits on top of the dashboard**. Large, light-weight KPI numbers. Progress bar: solid black, then peach, then a **hatched** remainder. **Bento grid of mixed sizes**. Table with photo thumbnails and soft status pills. Map tile with price clusters. | **Lister dashboard model**: top pill nav, big light numbers, bento of different sizes, hatched bar segment for "needs reconfirm", table rows with thumbnails and status pills. |
| **Krakow rentals** (Dribbble) | List + map split. Filter chips: active ones **outlined in the accent**, others filled grey. Large rounded cards (~20 px), each with a horizontal photo. Pins are dots; the selected pin opens a **floating card on the map**. "Search as I move the map" checkbox. One orange accent for price, pins and search. | Results page: outlined active chips, floating map card, "search as I move the map", one accent colour reserved for price and pins. |
| **BRIXEN** (Design Monks, architecture studio) | Cinematic **dark navy** night photo, warm orange CTA. Headline in sans with an **italic serif phrase**. **Annotations with leader lines** point at parts of the building ("Quality Assurance", "Built to Last"). Then a white section with a mixed-size photo collage and stats. | **Annotated photo**: leader-line callouts on a real room photo pointing to "গ্যাস লাইন", "IPS", "লিফট" (gas line, IPS, lift). Navy and warm accent fits Option E. Dark section followed by an airy white one. |
| **Zerion** (Design Monks reel, fintech) | Lifestyle photo of a real person holding a phone, with **white UI cards floating on the photo**. Bold sans caps statements, white sections, stat blocks. | **Real people + floating product UI**: a student on a Dhaka rooftop with our listing card and freshness tag floating beside them. |
| **Clarity** (Design Monks reel, SaaS) | Dark landscape (mountains) background, serif headline, orange pill CTA, **product UI tilted in 3D perspective**, then feature blocks with connector lines. | Product UI shown in perspective is allowed once, on the landing page. Connector lines between steps for the "how we check" chapter. |
| **Homyz** (Pinterest, landing video) | Dark hero "Discover Most Suitable Property" with a search bar, then a "Popular Residences" carousel of photo cards with price. | Seen only partly (login wall). Confirms search-in-hero plus a photo-card carousel below it. |
| **Ronas IT property management** (Pinterest → Dribbble) | Left sidebar, KPI row, colourful status pills, maintenance-request table, upcoming-units photo strip. | Admin console keeps a sidebar (many sections); lister dashboard uses top pills (few sections). |

### 5.1 What actually makes these feel "designed by a person"

1. **The image is the hero, not a gradient blob.** Architecture or people photography, often cut out, bleeding off an edge or rising out of the page.
2. **Layers cross boundaries.** Search cards straddle sections, cards overlap colour bands, UI floats on photos, annotations point into images. AI layouts stack boxes that never touch.
3. **Atmosphere instead of decoration.** Sky-to-white fades and dusk hazes that come *from the photo*, not floating colour blobs.
4. **Type contrast.** Large display sans plus one expressive element: a serif italic phrase, a script word in a pill, highlighted words. Numbers big and light, not bold.
5. **Soft, real depth.** Big-radius shells (20–32 px), diffuse shadows only on floating layers, pill navigation with a solid dark active state, circular icon buttons.
6. **Mixed sizes.** Bento grids and collages, not three equal cards.
7. **Rhythm.** A cinematic dark section, then an airy white one.
8. **Restraint.** Neutrals + one accent (orange, maroon or black), used for price, CTA and pins only.

### 5.2 Cautions

- **Most of these are luxury villas, and several look AI-rendered.** Our users rent a seat for ৳৫,০০০ (BDT 5,000). Copy the *craft* (layering, fades, type, depth), but the *subject* must be everyday Dhaka: six-storey buildings with balconies and water tanks, rooftops, mess rooms, lanes, real students. Luxury imagery would tell our users "this isn't for you".
- **Dribbble shots show the UI inside a floating frame on a pastel gradient.** That frame is presentation, not product. Don't ship it.
- Stats like "1200+ Listed Properties" and partner logo strips appear everywhere. We show them **only when the numbers are real and live** (trust rule).
- Several shots have tiny grey text (10–11 px) and low-contrast labels. Our contrast and Bangla size minimums still apply.

## Follow-up ideas from the frontend review, 12 Dec 2026

- **[Saved places prototype](pages/saved.md)** compares two saved places at phone width. Give monthly total, move-in cash, commute to the same campus and last confirmation their own aligned rows. Reuse the cost receipt and evidence chips. Show a lower bound wherever a charge is unknown.
- **Detail navigation:** the overview, facilities and location grouping in Wuraola Olaibi’s [Property Rental App](https://dribbble.com/shots/26104844-Property-Rental-App) suggests a compact jump menu for a long detail page. The listing now uses “Costs”, “Checks” and “Area” links.
- **Photography:** the [lister guide](pages/lister-flow.md) covers the shot list. For a future shoot, use Pinterest to collect framing and light references for a local shoot. Start with a window-lit room, the desk beside the bed and the shared kitchen. Photograph the actual unit and omit identifying address details. Reserve the neighbourhood skyline for the landing.

## Small interactions on existing pages, 12 Dec 2026

- [Menu dropdown](https://transitions.dev/transitions/menu-dropdown/) informed the filter and sort menus. Open from the edge nearest the control.
- [Number pop-in](https://transitions.dev/transitions/number-pop-in/) informed cost and count changes. Animate the whole localized value so Bangla digits and currency spacing stay together.
- [Panel reveal](https://transitions.dev/transitions/panel-reveal/) informed short dialog entrances and disclosure feedback. Keep focus and dismissal native.

Local CSS uses the existing soft easing over 150–210 ms, with transforms and opacity only. These animations run only under `prefers-reduced-motion: no-preference`. No third-party runtime or assets were added.
