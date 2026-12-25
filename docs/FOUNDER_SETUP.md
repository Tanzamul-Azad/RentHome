# What the founder needs to set up, step by step

The code can be finished without any of this, but real people cannot sign in, get codes or see
real places until these accounts exist. Steps are in the order to start them, because some take
days to approve.

**How to hand over a secret (API key, password, token):**

- Never paste it into chat, an issue, a commit or a screenshot.
- Locally, open `apps/api/.env` (copy `apps/api/.env.example` if it does not exist), add the line
  named in the step, save, and tell Claude "added X". `.env` is ignored by git.
- For production, the same names go into the hosting provider's secret settings or GitHub →
  repository → Settings → Secrets and variables → Actions. Claude will list the exact names when
  the deploy is wired.
- Pay for every service yourself. Claude does not enter card details.

## 1. Domain (start first: everything else needs it)

1. Choose the name, for example `bharaghor.com` (a `.com.bd` from BTCL needs a trade licence and
   takes longer; it can come later and point to the same site).
2. Buy it at a registrar. Cloudflare Registrar is the simplest, because step 2 uses Cloudflare
   anyway; Namecheap also works.
3. Tell Claude the domain name. It is not a secret.

## 2. Cloudflare: DNS and bot check

1. Create a free account at cloudflare.com and add the domain (if you bought it elsewhere, change
   the nameservers at the registrar to the two Cloudflare gives you).
2. **Turnstile (bot check on sign-in and reports):** Dashboard → Turnstile → Add widget → name
   "bharaghor", add the domain and `localhost`, mode "Managed". Copy the two keys:
   - `TURNSTILE_SITE_KEY` (public; can go in chat);
   - `TURNSTILE_SECRET_KEY` → `apps/api/.env`.
3. **R2 is not needed yet.** Owners' photos and the nightly backup stay on the server's own disk
   for the pilot. Copy the backups somewhere else now and then ([DEPLOY_FREE.md](DEPLOY_FREE.md)).

## 3. Email sender (sign-in codes by email, alerts)

1. Pick a provider that sends from your own domain: Amazon SES, Resend, Postmark or Brevo.
2. Add the domain in the provider and copy the DNS records it shows (SPF, DKIM, and a DMARC
   record) into Cloudflare DNS. Wait until the provider says "verified".
3. Create SMTP credentials and put one line in `apps/api/.env`:
   `EMAIL_URL=smtp+tls://USER:PASSWORD@HOST:587` and
   `DEFAULT_FROM_EMAIL=bharaghor <no-reply@your-domain>`.

## 4. SMS gateway (phone codes, weekly "still vacant?" texts)

1. Choose a Bangladeshi gateway with an HTTP API, for example SSL Wireless, Alpha SMS, BulkSMSBD or
   Infobip. Ask them for: price per SMS (Bangla SMS uses more parts), delivery reports, and API
   documentation.
2. Open an account. They usually ask for a trade licence or NID.
3. **Sender name:** a "masking" name (the SMS shows "bharaghor") needs BTRC approval through the
   gateway and can take weeks; start that request now. A non-masking number works meanwhile.
4. Send Claude the gateway's name and a link to its API documentation (not secret). Put the key in
   `apps/api/.env` as `SMS_API_KEY` (and `SMS_SENDER_ID` once approved). Claude then writes the
   gateway backend and switches `SMS_BACKEND` to it.

## 5. Google sign-in

**Done (25 Dec 2026):** the Google Cloud project "bharaghor" (`bharaghor-518718`), its sign-in screen,
the web client for `localhost:3000`, and i.m.tanjamul@gmail.com as a test user. The key is in
`apps/api/.env` on this computer only.

**Before launch**, once the domain and the Privacy page are live, at console.cloud.google.com with
the project "bharaghor" chosen → Google Auth Platform:

1. **Branding:** add the home page, the Privacy page, the Terms page and the domain.
2. **Clients → bharaghor web:** add `https://<domain>` and the redirect URI
   `https://<domain>/api/v1/auth/social/google/callback`.
3. **Audience → Publish app.** Until then only the listed test users can sign in. We ask only for
   name and email, so Google needs no security review.
4. Put `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` in the server's `infra/deploy/.env`.

On another computer: Clients → bharaghor web → add a secret → Download JSON, then
`node infra/local/google-key.mjs "<the downloaded file>"` and delete the download.

**Facebook** is left out for now. Meta opens Facebook Login to the public only after business
verification, which needs registered-business papers (ADR 0014).

## 6. The assistant's language model

The assistant already works without this. With a key, a language model understands more kinds of
questions and words the answers. Google's Gemini is asked first because it is free up to a daily
limit; OpenAI is asked when Gemini cannot answer; our own rules answer when neither can.

**Gemini (free):**

1. Go to https://aistudio.google.com/apikey → Create API key → choose the project "bharaghor". Do not
   turn on billing: without it the key cannot cost anything.
2. In a terminal in this folder run `node infra/local/assistant-key.mjs` and paste the key. It stays
   hidden and goes to `apps/api/.env` on this computer. Never paste it in chat.
3. Restart the API. The line under the question box then says that an AI may word the answers.

The free key takes only a few questions a minute over all visitors (about seven in our test on
26 December). Above that the rules answer for a minute, so nobody waits.

**OpenAI (paid):** an account needs credit first (platform.openai.com → Billing). Set a small monthly
limit there, then run `node infra/local/assistant-key.mjs openai`. Without credit it refuses, and the
rules answer.

A key that was ever pasted in a chat should be deleted at the provider and made again before launch.

On Gemini's free tier Google may use the questions to improve its products (we take phone numbers
and emails out first). A paid key does not have that; decide before the public launch (ADR 0018).

## 7. Hosting

You asked for no hosting cost (14 Dec 2026). The plan is in [DEPLOY_FREE.md](DEPLOY_FREE.md): one
Oracle Cloud "Always Free" server in Singapore runs everything. Only you can make the Oracle
account (it asks for a card to check identity; Always Free resources are not charged). After that a
teammate follows the steps in that file. Secrets go into the server's `infra/deploy/.env` and
GitHub's secret settings, never into chat.

## 8. Decisions only you can make

- **Repository visibility:** GitHub → the repository → Settings → General → Danger zone → Change
  visibility → Private. (Private repositories have a monthly limit on free CI minutes.)
- **Colour:** lock option E "Midnight & Off-white" (the current default) or name another.
- **Rotating hero phrases:** approve "No runaround / No hidden costs / No stale ads" (bn: ঝামেলা /
  লুকানো খরচ / পুরনো বিজ্ঞাপন ছাড়া) or change them.

## 9. Legal and words

1. **Lawyer:** send them the Terms page (`/en/terms`) and ask for: a review of the Terms under
   Bangladeshi law, a Privacy notice (what we collect: phone, email, name, saved places, approximate
   location used only in the browser; how long we keep it; how to delete the account) and a short
   Cookie notice (we only use the sign-in session and CSRF cookies). Claude builds the pages; the
   lawyer supplies the wording.
2. **Bangla review:** one native reader goes through every page in Bangla (switch with the
   language button) and notes anything that sounds machine-made.

## 10. Real places for launch

1. Pick 15–30 real vacant seats, rooms and messes across Dhaka with owners who agree.
2. For each: visit, take real photos (no filters, no edits beyond straightening), note the full
   monthly cost (rent, utilities, service charge, meals for mess, advance), and record the owner's
   permission and the visit date.
3. These are entered through the owner flow, and checked at the review desk.
