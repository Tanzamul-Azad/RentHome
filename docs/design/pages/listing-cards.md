# Listing cards and gallery: photo first (proposal, 24 Dec 2026)

**Job:** let a student or job holder on a mid-range Android phone judge a place from its photo, see the full monthly total and how fresh it is, and decide whether to open it.

**Built differently on 26 Dec 2026:** see "A wide page of equal cards" in [search-results.md](search-results.md). What follows is the earlier proposal.

Proposal only, nothing built. It replaces the "keep the horizontal rows" line (search-results.md, 12 Dec), so the founder should approve it first.

## References (patterns only, no assets taken)

| Link | Pattern | Why it fits | What we do not take |
|---|---|---|---|
| [Spotahome, Madrid](https://www.spotahome.com/s/madrid) | Photo counter on the card; type and move-in date right under it | Renters see how much there is to look at | Ratings, offer badges, a bare "checked" label |
| [HousingAnywhere, Berlin](https://housinganywhere.com/s/Berlin--Germany) | Price says whether utilities are included; "From" for starting rates | Matches our true-total rule | Ratings, review counts, price-like discounts |
| [Zillow redesign, press release](https://zillow.mediaroom.com/2023-10-23-Zillow-unveils-a-new-look-for-property-pages,-their-biggest-redesign-in-5-years) | Media first; a tap opens a full-page magazine-style photo view | One tap from glance to looking properly | 3D tours (weight) |
| [Airbnb photo tour](https://news.airbnb.com/airbnb-2023-winter-release-highlights) | Photos grouped by room | "Where is the toilet?" is answered at once | AI sorting; we use the lister's photo kind |
| [Airbnb-style grid, Modula](https://wp-modula.com/airbnb-inspired-image-gallery/) (third party, search summary) | One large plus four small, "Show all photos" | We already have this; keep it | Code |
| [NN/g, text over images](https://www.nngroup.com/articles/text-over-images/) | Darken under text, test against the lightest photo | Listers' phone photos vary a lot | Blur behind text (costly on mid-range phones), text shadows |
| [Realest, Ena Crnoja](https://dribbble.com/shots/22517369-Realest-Real-Estate-Agency-Website-UI-Design) (search summary; screen not seen) | Grid of large image cards with sort and filter | Supports a photo grid on desktop | Layout and art |
| [Room & Flat rent app, Faruk Hossain](https://dribbble.com/shots/25639190-Room-Flat-rent-app) (search summary; screen not seen) | Rental cards with save, compare and map | Same tasks as ours | "Verified listings" label |

Pinterest and the Dribbble screens would not load, so the look itself still needs a human glance at both.

## A. Result card

1. **Photo is the card.** Phone: 4:5 for the lead, 4:3 for the rest. Desktop grid: 4:3. `object-cover`, never edited.
2. **Blended text block, bottom-left:** total (large, light, tabular) with "a month", then category and block. Freshness chip top-left, save heart (44 px) top-right.
3. **Fact strip under the photo, two or three lines:** breakdown with unknowns named ("utilities unknown"; the photo then says "from ৳…"), move-in cash, evidence chips with dates. Photo counter "1/6" bottom-right. The whole card is one link; the heart stays separate. Hover changes the border only.

```
390                              1440 (one grid cell)
+------------------------------+  +----------------------+
|[Confirmed 6 h ago]      [♡] |  |[Confirmed 6 h]    [♡]|
|          photo               |  |        photo         |
|░░░ fade ░░░░░░░░░░░░░░░░░░░░|  |░░░░░░░░░░░░░░░░░░░░░░|
|▓ from ৳5,200 a month         |  |▓ ৳6,400 a month      |
|▓ Seat in Banasree C     1/6 |  |▓ Room in Rampura  1/4|
+------------------------------+  +----------------------+
 ৳4,500 rent + utilities unknown   breakdown
 Move-in ৳… · Owner permission 7 Dec   move-in · check, date
```

## B. Mixed-size results

4. **Lead, then pairs.** The first result in the chosen sort spans the full list column; the rest sit two up from 1024 px, one up on phones. Size follows position only. It never looks "featured", sponsored or better checked.
5. **Rhythm without reshuffling.** Every seventh result is full width again (7th, 13th). DOM order equals sort order. A card with no usable photo takes the standard size. Skeletons use the same geometry; only the first photo has priority.

```
390                1440: list 60%                      map 40%
+--------------+   +--------------------------------+  +----------+
| lead 4:5     |   | 1  lead 16:9, text on photo    |  |          |
+--------------+   +--------------------------------+  |  sticky  |
| 2    4:3     |   +---------------+ +--------------+  |  area    |
+--------------+   | 2   4:3       | | 3   4:3      |  |  circles |
| 3    4:3     |   +---------------+ +--------------+  |          |
+--------------+   +---------------+ +--------------+  |          |
      [Map]        | 4             | | 5            |  +----------+
```

## C. Listing page gallery

6. **Cover carries the headline.** Same block of text as the card (total, category, block, freshness), so the view transition from the card feels continuous. Full-bleed on phone; 1+4 mosaic on desktop with text on the large photo only.
7. **Room chips** under the cover (Room, Bathroom, Kitchen, Building), built from `photo.kind`; a tap jumps to that photo. The full-screen viewer groups by the same kinds. 44 px, horizontal scroll inside the row only.
8. **Say what is missing:** "No bathroom photo yet" in plain ink below the chips, only for a kind expected for that category. It is honest and tells the renter what to ask on a visit.

```
390                        1440
+------------------------+ +------------------------+-----+-----+
|        swipe           | |                        |     |     |
|▓ ৳5,200 a month        | |                        +-----+-----+
|▓ Seat in Banasree  1/6 | |▓ ৳5,200  Seat, C block |     |all 6|
+------------------------+ +------------------------+-----+-----+
[Room][Bath][Kitchen]      [Room][Bath][Kitchen]   No roof photo yet
```

## Readable text on real photos

- The scrim is a separate layer in the midnight token, anchored to the text box, so it grows with Bangla lines: `from-midnight/88 via-midnight/75 to-transparent`.
- Every glyph sits on at least 75% midnight; the fade is the box's empty top padding (48 px). Over a pure white photo, `on-midnight` text is then about 6:1 (the floor for 4.5:1 is about 63%). Do not use `on-midnight-muted` on a photo.
- Chips, counter and heart carry their own solid or 85%+ ground.
- **On the photo:** total (with "from" when partial), "a month", category, block, freshness, counter.
- **Off the photo:** breakdown, move-in cash, evidence, house rules, features, "why it matches", sample notice.
- Bangla runs longer: let the block wrap to two lines, never truncate the price, cap the block at 45% of photo height and move commute below. Test a white photo and a dark one in bn and en at 360, 390, 768, 1024 and 1440.

## Avoid

- Hover zoom. `gallery.tsx` preview tiles currently scale on hover; remove that when this is built.
- Carousels on every result card (more images to load, swipe fights page scroll).
- Editing, filtering, AI retouching or upscaling photos; stretching a tiny photo into the lead slot.
- "Negotiable", bare "Verified", stars, view counts, "popular" or urgency labels.
- Animating anything but opacity and transform; animating the scrim.
