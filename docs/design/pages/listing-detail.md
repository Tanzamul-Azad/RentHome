# Listing detail

**Job:** let a renter decide whether to contact the owner: is it real, current, what does it cost in total, and where roughly is it.

**Users:** renters arriving from search, the landing deck or a shared link.

**Route:** `/[lang]/listing/[id]`. Unknown ids show "This listing is no longer here" with a way back to search.

## Sections, in the order users ask

| # | Section | User question it answers | Pattern chosen |
|---|---|---|---|
| 1 | Gallery | What does it look like? | Large first photo that morphs from the search card (view transition), then the rest |
| 2 | Title and freshness | What and where, and is it still free? | Category in block, "Confirmed … ago" chip |
| 3 | Cost panel | What will I pay each month and to move in? | Monthly total with breakdown; unknown parts say "unknown" and the total reads "from …, a month" |
| 4 | Evidence | Who checked it, and when? | Evidence chips with the check's name and date |
| 5 | Features and commute | Does it fit my day? | Feature list, commute minutes |
| 6 | Area | Where roughly? | Block and area only; never an address or pin |
| 7 | Contact | How do I reach the owner? | Sign-in first; the phone number is never shown before an explicit reveal |
| 8 | Nearby | What else is free near here? | Up to three cards from the same area |

## States

Skeleton while live data streams; not-found page; error boundary; unknown values labelled, never zero.
