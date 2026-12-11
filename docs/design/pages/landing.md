# Landing

**Job:** in one scroll, show a renter that bharaghor lists real, currently vacant places with their full cost, and get them into search (or an owner into the list flow).

**Users:** students and young job holders near Rampura and Banasree; owners with a free room.

**Route:** `/[lang]`; `/` redirects to `/en` (English is the default, ADR 0006). A port of the approved prototype `prototype/v4-blend.html` (same markup, CSS and motion), with real data and real links.

## Sections, in the order users ask

| # | Section | User question it answers | Pattern chosen | Notes on the port |
|---|---|---|---|---|
| 1 | Hero | Can I find something for me here? | Full-bleed aerial video, rotating To-Let word, live Dhaka clock, search card straddling the edge | Search card links to `/search` with the shown filters; the tabs change its `type`. Bangla puts the rotating phrase first ("লুকানো অগ্রিম / বাদ দিন।") so the sentence reads naturally |
| 2 | Deck | What is free right now? | Pinned pile that fans out (desktop), swipe row (phone) | Cards are the five most recently confirmed sample listings, with real freshness, total ("from" when partial) and a link to each listing |
| 3 | Statement | Can I trust it? | Words fill in as you read | As prototype |
| 4 | How we check | How do you check? | Scroll-driven 3D clay building (three.js), four steps | Model module ported from `prototype/shared/building3d.js`; HDRLoader replaces the deprecated RGBELoader |
| 5 | Window | What is it like inside? | Zoom into one lit window, into a room, with evidence pins | As prototype |
| 6 | Areas | Where are rooms free, and how far from campus? | Campus chips, area rows, MapLibre map with approximate zones and moved dots | Counts come from the same sample listings search shows; map pins never mark a building |
| 7 | Budget | What will it cost in total? | Live calculator: rent + bills + two months' advance | As prototype |
| 8 | Gallery | Is it real? | Three drifting columns of unfiltered photos | Captions describe the picture, not a place we have not verified |
| 9 | Owners | How do I list? | Three steps, sample weekly SMS | CTA goes to `/list` (the prototype's WhatsApp link is gone: there is no number yet) |
| 10 | FAQ | What do people ask first? | Topic filter, smooth open and close | Questions are the help page's FAQ, so both pages say the same thing; "Open help" links to `/help` |
| 11 | Footer | Where next? | CTA, trust list, link columns, language switch | Every link goes to a real page; Terms, Privacy and Cookie links were dropped until those pages exist |

## Bold moment

The "How we check" chapter: the building assembles, free rooms light up, the camera enters one flat and its full cost slides out.

## States

- **Reduced motion or Save-Data:** every section visible at rest; no video, WebGL, smooth scroll or preloader.
- **No WebGL / map failure:** the 3D chapter shows a still photo (`no-3d`); the map card hides (`no-map`).
- **Loading:** a branded preloader on the first landing visit in a session only (0.45 s at least, 1.6 s at most); images shimmer until they load.
- **Sample data:** the footer says listings, dates and prices are sample data.
