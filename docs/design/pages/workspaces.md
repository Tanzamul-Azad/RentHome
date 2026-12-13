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

## Reviewer · /[lang]/admin in development

1. Reviewers need the queue, the facts, missing checks and a record of a decision.
2. A selected case and evidence share a screen on desktop. On phones, open a case from the queue and return to it.
3. Use the same navigation, spacing and type as the owner workspace. The KPI row shows the queue (sky), reports (blush), decisions (mint) and missing owner permission (amber). Queue items are bordered cards with a status chip. Evidence sits on a white card and the decision on a sky panel. The accent is reserved for issues.
4. Share public sample data only. Keep preview decisions in this browser. Real review stays in Django Admin per ADR 0005.
5. Handle no matches, incomplete evidence, required reasons, history and blocked storage. No private fields, uploads or staff tokens.

## References

[Design Monks Dwelio](https://www.designmonks.co/projects/dwelio-a-modern-real-estate-experience) informed the property summary and cost emphasis. [Trackory](https://www.designmonks.co/projects/trackory-smart-shipment-intelligence) informed the path from a status to the next task. [SolGuruz](https://dribbble.com/shots/26427422-Smart-Property-Management-Dashboard-UI) groups the rent, status and actions by property. [Tyler Jones](https://dribbble.com/shots/25799393-Property-Management-Dashboard) separates tenant tasks from inventory. [Daria Dolia](https://dribbble.com/shots/26975785-Content-Management-AI-Assisted-Moderation-Dashboard) informed search and filters in the review queue.

## Redesign references (13 Dec 2026)

- [EstateFlow landlord dashboard, Brightin Studio](https://dribbble.com/shots/27839829-Landlord-Dashboard-Rental-Property-Management-SaaS): KPI tiles above the work, and grouped navigation.
- [RentEasy landlord dashboard, John Ola](https://dribbble.com/shots/25509656-RentEasy-Landlord-Dashboard-Design): property cards with their own actions, and a side list of enquiries.
- The founder's rule (ADR 0007): each kind of information sits on its own ground.

We show only figures the owner's own data supports (counts, the 48-hour window, sums of listed totals). There are no invented views, revenue or ratings.
