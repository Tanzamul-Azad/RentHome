# Owner and staff frontends

## Owner · /[lang]/host

1. The owner needs to spot a vacancy that needs confirmation, check its price and handle a question.
2. Use the shared site header, then an inventory with real sample thumbnails, a narrow navigation rail, state filters and one next action per row.
3. Use midnight navigation on a white page. A row of KPI tiles each has its own ground: mint for showing to renters, maroon blush for needing an answer, sky for open questions, and midnight for the monthly totals on show. The tiles for showing, needing an answer and questions filter the list or open the tab. Next come the overdue card on a blush wash, a segmented filter, and unit cards with a coloured status chip and a 48-hour freshness bar. At xl, a side panel shows the latest questions and the checks per place. Phone actions stay under the unit.
4. Reuse the listing fixtures, local photo renditions, draft resume, listing links and cost formatter.
5. Handle empty filters, no enquiries, declined storage, stale availability, confirmation and undo. The sample workspace never publishes to search.

### Onboarding and order (founder review, 13 Dec 2026)

The founder found the owner page hard to start with. The page now reads top to bottom as "what to do, how it stands, everything":
1. **Shared site header**, as on every page.
2. **Page head**:
   - a one-line lede: renters see a place only while you keep it confirmed;
   - the "List a place" button.
3. **Setup guide**, "Get your places seen":
   - how it works in three phrases: you list it, we check it, you confirm every 48 h;
   - progress segments, then five steps read from the owner's own data: add a place, show permission, let us visit, confirm vacant, answer questions;
   - only the next step is open, with its one action;
   - from lg it is a five-column stepper with the next step's detail under it;
   - "Hide guide" collapses it to a sky chip, kept on this device; it disappears once all steps are done.
4. **KPI tiles**, now with icons.
5. **"Needs you now"**: the overdue card, under a maroon-dot heading.
6. **"All your places"**: the segmented filter, then the unit cards.
7. **Aside**:
   - the Owner Pro "Coming soon" card (ADR 0008);
   - the latest questions and the checks per place, at xl.

Motion: tiles and cards rise in with a 50–60 ms stagger, bars grow with scaleX, and tiles and cards lift 2 px on hover. All of it is transform and opacity only, and off under reduced motion.

References:
- [Onboarding checklist patterns, SaaSFrame](https://www.saasframe.io/patterns/onboarding-checklist): progress counts only real, completed actions.
- [Shopify app setup guide](https://shopify.dev/docs/api/app-home/patterns/compositions/setup-guide.md): one expandable step with its action, and dismissible.
- [Onboarding checklists on Dribbble](https://dribbble.com/search/onboarding-checklist): progress segments and a "next step" emphasis.
- [Landlord dashboards on Dribbble](https://dribbble.com/search/landlord-dashboard): owner onboarding inside the dashboard rather than a separate wizard.

## Review desk · /[lang]/admin

**Job:** a reviewer decides whether a place may go live, often on a phone during the visit (ADR 0013).

| The reviewer asks | The desk answers |
|---|---|
| What is waiting, and what has waited longest? | The title counts the queue; the line under it names the longest wait. The list runs longest wait first. |
| What should I look at twice? | "Look closer": the same photo elsewhere, an unusual cost, earlier reports, missing parts of the cost. Facts, never a score. |
| Is this what renters will see? | The renter's own gallery, the owner's answers, and the monthly bill with unknown parts marked. |
| What did I check? | Each check is recorded for today, or taken back. Visit photos are added from the phone's camera. |
| What do I tell the owner? | Send back asks for one reason and a note, which the owner reads in My places. |

- **Layout:** the case on the left, the queue on the right in a panel that resizes and folds. Phones show the list, then one case.
- **Decision bar:** stays at the bottom of the case. Approve is off until the place has a photo.
- **Reports:** the renter's words first, then three outcomes: take the place down, keep it, or dismiss.
- **Decisions:** one record of places and reports, newest first, with the reason.
- **Pilot:** renters and owners in touch leads the board; every other measure sits against its target from `docs/REQUIREMENTS.md`.
- **States:** signed out, not a reviewer, loading, failed, nothing waiting, no match, already decided by a colleague, changed underneath.

## References

[Design Monks Dwelio](https://www.designmonks.co/projects/dwelio-a-modern-real-estate-experience) informed the property summary and cost emphasis. [Trackory](https://www.designmonks.co/projects/trackory-smart-shipment-intelligence) informed the path from a status to the next task. [SolGuruz](https://dribbble.com/shots/26427422-Smart-Property-Management-Dashboard-UI) groups the rent, status and actions by property. [Tyler Jones](https://dribbble.com/shots/25799393-Property-Management-Dashboard) separates tenant tasks from inventory. [Daria Dolia](https://dribbble.com/shots/26975785-Content-Management-AI-Assisted-Moderation-Dashboard) informed search and filters in the review queue.

## Redesign references (13 Dec 2026)

- [EstateFlow landlord dashboard, Brightin Studio](https://dribbble.com/shots/27839829-Landlord-Dashboard-Rental-Property-Management-SaaS): KPI tiles above the work, and grouped navigation.
- [RentEasy landlord dashboard, John Ola](https://dribbble.com/shots/25509656-RentEasy-Landlord-Dashboard-Design): property cards with their own actions, and a side list of enquiries.
- The founder's rule (ADR 0007): each kind of information sits on its own ground.

We show only figures the owner's own data supports (counts, the 48-hour window, sums of listed totals). There are no invented views, revenue or ratings.

## Colour and order redesign (founder review, 14 Dec 2026)

The founder found the dashboard's colours inconsistent: mint, blush and midnight tiles, a sky→mint wash, a midnight Pro card with a maroon badge and a brown progress bar all competed. Now each colour has one meaning across the owner page, the review desk and the listing page:

| Colour | Means | Where |
|---|---|---|
| Midnight | The key figures, the page's one bold moment | The head band; the listing's price head |
| Green (fresh) | Showing to renters, or a check done | The "showing" dot, vacant chips, done checks |
| Maroon (accent) | Needs you now | "Need your answer" lifts out of the band on accent-soft when above zero; the overdue card; overdue bars |
| Navy and sky | In progress, actions | Buttons, guide progress, in-review chips, partial checks |
| Grey | Set aside | Rented |

Amber and brown are no longer used on the owner page. App surfaces stay flat (no gradients); midnight is a flat ground.

Order: the shared site header, then a midnight head band with the title, lede, "List a place" (light button), the Dhaka skyline from 1280 px, and along its foot the figures (showing, needing an answer, monthly totals on show). The figures filter the list from either tab. Next come the setup guide on flat sky, "Needs you now", all places, and the aside: Owner Pro on plaster with a navy "Coming soon" chip, then checks per place with navy or green bars. The side rail is white, with the current section in navy, so midnight appears once per screen.

References for this pass:
- [Property management dashboards on Dribbble](https://dribbble.com/search/property-management-dashboard): a dark summary band above light work areas.
- [Stripe Dashboard home](https://dashboard.stripe.com): figures first, few colours, each status colour used for one meaning only (pattern only).
