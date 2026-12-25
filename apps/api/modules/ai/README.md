# Module: ai

**Owns:** the assistant: `GET /v1/assistant` (is a model on?) and `POST /v1/assistant` (one question with the talk so far). ADR 0018.

| File | What |
|---|---|
| `services.py` | Chooses who answers: Gemini when there is a key and quota, else the rules |
| `rules.py`, `topics.py` | Finds the search, home, topic or page in Bangla, Banglish or English |
| `tools.py` | What the assistant can look up; the rules and the model use the same ones |
| `gemini.py` | The model: tool calls, and the check that every number came from a tool |
| `facts.py` | The renting and site facts the model may use |
| `private.py` | Takes phone numbers and emails out before anything goes to Google |
| `reply.py` | The answer's shape |

The web writes the sentences for the rules' answers (`packages/i18n/messages/assistant.*.json`), so change a fact in both places. A new kind of question needs a pattern in `topics.py` and a test.

Nothing is stored except the count of searches (`modules/analytics`). Settings: `GEMINI_API_KEY`, `GEMINI_MODEL`, `ASSISTANT_CALLS_PER_DAY`, `ASSISTANT_RATE`.

Django app. Boundary: other modules use it only through `services.py` and its domain events, never its models. See `apps/api/README.md` and `docs/MASTER_PLAN.md` §6.
