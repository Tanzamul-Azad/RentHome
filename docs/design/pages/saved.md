# Saved places and comparison

Students and workers return to a shortlist to decide which rooms are worth visiting.

| Question | Pattern |
| --- | --- |
| Where are my places? | Saved places in the desktop header and phone tabs. Show a sign-in return link or the empty state with the Dhaka street drawing. |
| Which are worth a visit? | A photo, current confirmation, monthly total and move-in amount per place. Sort by recent saves, price or freshness. Unavailable items follow the active list. |
| How do I compare? | Choose two on the cards. The action stays within reach, above the phone tabs. The pair has a dedicated URL and must belong to this account. |
| Which one fits? | Two aligned columns with photos and linked titles. Compare the monthly total, advance-inclusive move-in cost, freshness, routes, features and dated checks. Unknown amounts stay explicit. Each destination gets its own row. |

Use the existing navy, sky, warm canvas, maroon hearts, receipt rules, tabular numbers and rounded surfaces. Keep both columns visible on phones. Loading has a skeleton, request failures have retry and a stale pair has a route back to selection.

## State and navigation

The page keeps `pick`, `sort` and `shown` in the URL. Resolve the selected IDs against the current account before displaying the two columns. Keep the public fixture catalogue in a lazy chunk behind sign-in. Replace this lookup with the inventory API when available. Empty, unavailable and missing-route states must remain distinct.

The first 20 cards load with a count and a link for the next page when needed. Opening more focuses the first new listing. Detail returns to the previous comparison or list. Keep the dated evidence labels, the lower-bound amount and the current confirmation in both views.

## References

- [Ilias Miah’s saved and compare flow](https://dribbble.com/shots/26816244-Real-Estate-App-Saved-Compare-History-Price-Alerts-UIUX) informed explicit selection on the shortlist.
- [Airbnb’s wishlist comparison](https://www.airbnb.com/help/article/4274) groups equivalent facts across saved homes.
- [Baymard comparison examples](https://baymard.com/ecommerce-design-examples/39-comparison-tool) informed keeping row labels and values together on narrow screens.
- [Wuraola Olaibi’s rental details](https://dribbble.com/shots/26104844-Property-Rental-App) informed the jump links and grouping everyday facilities separately from cost.

The selection check, count and comparison bar use the same short feedback animations as the filter sheet. Reduced motion shows each change immediately.
