# Owner and staff frontends

## Owner · /[lang]/host

1. The owner needs to spot a vacancy that needs confirmation, check its price and handle a question.
2. Use the shared site header, then an inventory with real sample thumbnails, a narrow navigation rail, state filters and one next action per row.
3. Use midnight navigation on a white page. A row of KPI tiles each has its own ground: mint for showing to renters, sun yellow for needing an answer, sky for open questions, and midnight for the monthly totals on show. The tiles for showing, needing an answer and questions filter the list or open the tab. Next come the overdue card on a sun-yellow wash, a segmented filter, and unit cards with a coloured status chip and a 48-hour freshness bar. At xl, a side panel shows the latest questions and the checks per place. Phone actions stay under the unit.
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
   - the Owner Pro "Coming soon" card (ADR 0019);
   - the latest questions and the checks per place, at xl.

Motion: tiles and cards rise in with a 50–60 ms stagger, bars grow with scaleX, and tiles and cards lift 2 px on hover. All of it is transform and opacity only, and off under reduced motion.

References:
- [Onboarding checklist patterns, SaaSFrame](https://www.saasframe.io/patterns/onboarding-checklist): progress counts only real, completed actions.
- [Shopify app setup guide](https://shopify.dev/docs/api/app-home/patterns/compositions/setup-guide.md): one expandable step with its action, and dismissible.
- [Onboarding checklists on Dribbble](https://dribbble.com/search/onboarding-checklist): progress segments and a "next step" emphasis.
- [Landlord dashboards on Dribbble](https://dribbble.com/search/landlord-dashboard): owner onboarding inside the dashboard rather than a separate wizard.

## Admin console · /[lang]/admin

**Job:** the team sees what needs a person now, deals with it, and can say later who did what (ADR 0017).

| The admin asks | Section | The console answers |
|---|---|---|
| What needs me now? | Overview | The title counts everything waiting. A midnight panel gives each queue its number and its longest wait, and opens it. |
| Is the service growing and healthy? | Overview | People, places, conversations and searches: the last seven days against the seven before, and a bar a day for four weeks; the same numbers as a table. Below, six measures against their targets. |
| May this place go live? | Places | The review desk, described below. |
| Where is that one place? | Places, all | Any place by code, area, owner or phone, with its state, full monthly cost and "Take down". |
| Who is complaining, and is it a pattern? | Complaints | The renter's words, other complaints about the same place, then take down, keep or dismiss. |
| What do people ask us? | Questions | The question and one answer box. It is emailed when they left an email address, saved for a call when they left a phone number. |
| Is this story fit to show? | Stories | Show on the site, do not show, or take off again. |
| Who is this person? | People | Masked contact details, places, sign-ins, suspend or allow again, role. |
| Are we earning or spending? | Money | The month's balance first, then six months above and below one line, then every entry. |
| Who did this? | Log | Day by day: time, person, action, whom or what it was about, and the note. Nobody can change a line. |

- **Frame:** the section rail on the left from 1024 px. On phones the bottom bar holds the first four sections and "More". The section, and the open case or person, are in the address: a colleague can send a link, and the back button returns to the list.
- **By role:** a section a person may not open is not in the rail, and its address leads to the first one they may.
- **Colour:** midnight for the panel of waiting work and the month's balance, maroon only for counts that wait and for destructive actions, green only for a target met. Charts use navy; money that went out is grey, below the line.
- **Actions that affect someone** (suspend, take down, undo) ask for a reason in a dialog, and the reason goes in the log.

### Places waiting (the review desk)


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
- **Decisions:** past decisions, newest first, with the reason.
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
| Maroon (accent) | Needs you now | "Need your answer" lifts out of the band on sun-soft when above zero; the overdue card; overdue bars |
| Navy and sky | In progress, actions | Buttons, guide progress, in-review chips, partial checks |
| Grey | Set aside | Rented |

Amber and brown are no longer used on the owner page. App surfaces stay flat (no gradients); midnight is a flat ground.

Order: the shared site header, then a midnight head band with the title, lede, "List a place" (light button), the Dhaka skyline from 1280 px, and along its foot the figures (showing, needing an answer, monthly totals on show). The figures filter the list from either tab. Next come the setup guide on flat sky, "Needs you now", all places, and the aside: Owner Pro on plaster with a navy "Coming soon" chip, then checks per place with navy or green bars. The side rail is white, with the current section in navy, so midnight appears once per screen.

References for this pass:
- [Property management dashboards on Dribbble](https://dribbble.com/search/property-management-dashboard): a dark summary band above light work areas.
- [Stripe Dashboard home](https://dashboard.stripe.com): figures first, few colours, each status colour used for one meaning only (pattern only).

## Messages · /[lang]/messages (26 Dec 2026)

**Job:** a renter and an owner agree on a visit without leaving the site, and each knows where things stand.

- **Panes:** the list of conversations and the conversation; from 1280 px a third pane keeps the place in view (photo, monthly total, freshness, the agreed visit). Below 1024 px one pane at a time.
- **Visits:** a day and an hour picked from chips (8 am to 8 pm, within 30 days). The visit is a card in the conversation, not a sentence: agree, another time, or cancel. Once agreed, it stays at the top of the conversation.
- **Quick replies** offer what the person is likely to need next, and only fill the box; nothing is sent by itself.
- **Seen** shows under the last message once the other person opened it.
- **WhatsApp:** the owner decides, when listing, whether signed-in renters may ask for their number and whether WhatsApp is fine too. Only then does the WhatsApp mark appear on the place page and in the conversation. The number is asked for on the tap, counted against the daily limit and logged like any other look at a number.
- **Looks:** midnight head, a soft sky ground, own messages on a navy blend and theirs on white. Blended colour here is the founder's wish.

## Second step for staff (26 Dec 2026)

White on the left with the one thing to do, midnight on the right with the QR code and three numbered steps (ADR 0020). On a phone the QR code gives way to a button that opens the app on that phone.
