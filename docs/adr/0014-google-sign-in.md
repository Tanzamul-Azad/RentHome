# ADR 0014: Google sign-in through our own API; no Facebook for now

Date: 25 Dec 2026 · Status: accepted

**Context:** SMS codes need a paid gateway and business papers, so at launch most people need another quick way in. Google sign-in costs nothing. Meta gives public access to Facebook Login only after business verification, which needs registered-business papers the pilot does not have. ADR 0010 already decided to write sign-in without new packages.

**Decision:**
- The API talks to Google itself (authorization code flow with PKCE, `state` and `nonce`) in `modules/identity/google.py`. The browser is only sent to Google and back; no Google script runs on our pages.
- We ask for the person's id, email and name. Google's tokens are read once and never stored.
- `SocialLogin` links Google's permanent id for the person to our account. A matching email joins an existing account only where Google runs that mailbox (Gmail, or a Workspace domain). For any other address the person signs in with an email code, because Google cannot promise the address is still theirs.
- `GET /v1/auth/methods` says which ways in are set up. The page shows only those, so a missing SMS gateway or email sender never leads to a dead button.
- Facebook is not offered. It can be added beside Google later: `SocialLogin.provider` leaves room for it.

**Consequences:**
- Each address the site runs on needs its own redirect URI on the Google client: `<site>/api/v1/auth/social/google/callback`.
- Until the Google app is published, only its listed test users can sign in.
- Deleting an account deletes its Google link. The privacy page has to say what we take from Google.
