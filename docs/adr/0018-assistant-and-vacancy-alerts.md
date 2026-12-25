# ADR 0018: An assistant that can do things, and alerts at the moment a home is vacant

Date: 25 Dec 2026 · Status: accepted · Replaces the "never calls these AI" rule of ADR 0016 for the assistant

**Context:** the founder asked for an AI agent in place of the "say it in your own words" box: one that searches, opens homes, helps with renting and with the site, on a free API (Gemini or Codex), and for a message when a home that fits becomes vacant. Running costs stay at 0 taka (ADR 0012), and an answer about a home must never be invented.

**Decision: the assistant** (`modules/ai`, `POST /v1/assistant`; the panel in `apps/web/src/features/assistant`)

- **Rules first.** Word lists and patterns, in Bangla, Banglish and English, find the search, the home meant ("the second one"), the topic or the page. This works without any key and is what development, tests and an empty quota use.
- **A language model when there is a key:** Google's Gemini first, for its free tier (`GEMINI_API_KEY`), then OpenAI, which is paid (`OPENAI_API_KEY`, added 25 Dec 2026). Both sit behind the same tools and the same check of every number. The model chooses among our own tools (search, a home, the rent guide, the site's facts, a page) and words the answer. It cannot reach anything else and changes nothing on an account.
- **Homes, prices and links always come from our database**, as cards beside the text. A model answer with a number that is not in what the tools returned is thrown away and the rules answer instead. So does any error, timeout or used-up quota (`ASSISTANT_CALLS_PER_DAY`).
- **They get as little as possible.** Google's free tier may use what is sent to improve its products, and people may read it. OpenAI does not train on API calls by default and keeps them up to 30 days; we ask it to store nothing more. Phone numbers and email addresses are taken out first, no name or account goes along, and the panel and the Privacy page say so.
- **Nothing is kept.** The conversation lives in the browser tab.
- **Why not Codex:** its free use belongs to a person's ChatGPT sign-in, for that person's own work. It is not an API a public site may call.

**Decision: alerts** (`modules/discovery/renter.py`)

- Opening a place to search publishes `PLACE_OPENED`; every alert it fits is told right away (or once a day, as chosen), by email, SMS or both, with the place, the full monthly cost and a link.
- The same homes wait on the site as "new" until they are opened. An alert remembers what it has told, so nobody hears twice; a place that was let and comes back is news again.

**Consequences:**

- The site is useful with no key, and better with one. The founder can add or remove the key at any time.
- A new kind of question needs a rule and a test, and a fact in `facts.py`.
- Email and on-site news are free. SMS needs a paid gateway. Browser push needs a new package and is not built.
- Before a public launch, weigh a paid key: Google does not use paid calls to improve its products.
