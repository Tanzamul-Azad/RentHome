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

## 2. Cloudflare: DNS, bot check and photo storage

1. Create a free account at cloudflare.com and add the domain (if you bought it elsewhere, change
   the nameservers at the registrar to the two Cloudflare gives you).
2. **Turnstile (bot check on sign-in and reports):** Dashboard → Turnstile → Add widget → name
   "bharaghor", add the domain and `localhost`, mode "Managed". Copy the two keys:
   - `TURNSTILE_SITE_KEY` (public; can go in chat);
   - `TURNSTILE_SECRET_KEY` → `apps/api/.env`.
3. **R2 (owners' photo uploads):** Dashboard → R2 → Create bucket `bharaghor-photos`, location
   "Asia-Pacific". Then R2 → Manage API tokens → Create token with "Object Read & Write" on that
   bucket only. Put in `apps/api/.env`:
   - `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET=bharaghor-photos`.
   Until this exists, uploads are stored in a local folder in development.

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

## 5. Google and Facebook sign-in

Both need the domain and a public Privacy page first (step 8).
1. **Google:** console.cloud.google.com → new project "bharaghor" → APIs & Services → OAuth consent
   screen (External, app name, support email, the domain, the Privacy page URL) → Credentials →
   Create OAuth client ID → Web application. Claude will give the exact "Authorized redirect URI"
   when the sign-in is wired. Then put `GOOGLE_CLIENT_ID` (public) and `GOOGLE_CLIENT_SECRET`
   (`apps/api/.env`).
2. **Facebook:** developers.facebook.com → My Apps → Create app → "Authenticate and request data
   from users with Facebook Login" → add the domain and Privacy page URL → Facebook Login settings
   take the redirect URI Claude gives you. Put `FACEBOOK_APP_ID` and `FACEBOOK_APP_SECRET`.
   Facebook asks for business verification before going live.

## 6. Hosting

Recommended for the pilot: one provider with a Singapore region (closest to Dhaka), managed
database backups, and no server to patch:
- **DigitalOcean (Singapore):** App Platform for the web and the API, Managed PostgreSQL (has
  PostGIS), Managed Valkey/Redis, and its Spaces or Cloudflare R2 for photos.
- Alternatives: AWS (Singapore) is more work; a single VPS with Docker Compose is cheapest but you
  then own backups and updates.

Steps once you decide: create the account and a team, add a payment method, and invite nobody yet.
Tell Claude the choice; Claude then writes the production image and the deploy job, and tells you
which secrets to add (a deploy token and the database address).

## 7. Decisions only you can make

- **Repository visibility:** GitHub → the repository → Settings → General → Danger zone → Change
  visibility → Private. (Private repositories have a monthly limit on free CI minutes.)
- **Colour:** lock option E "Midnight & Off-white" (the current default) or name another.
- **Rotating hero phrases:** approve "No runaround / No hidden costs / No stale ads" (bn: ঝামেলা /
  লুকানো খরচ / পুরনো বিজ্ঞাপন ছাড়া) or change them.

## 8. Legal and words

1. **Lawyer:** send them the Terms page (`/en/terms`) and ask for: a review of the Terms under
   Bangladeshi law, a Privacy notice (what we collect: phone, email, name, saved places, approximate
   location used only in the browser; how long we keep it; how to delete the account) and a short
   Cookie notice (we only use the sign-in session and CSRF cookies). Claude builds the pages; the
   lawyer supplies the wording.
2. **Bangla review:** one native reader goes through every page in Bangla (switch with the
   language button) and notes anything that sounds machine-made.

## 9. Real places for launch

1. Pick 15–30 real vacant seats, rooms and messes in Rampura and Banasree with owners who agree.
2. For each: visit, take real photos (no filters, no edits beyond straightening), note the full
   monthly cost (rent, utilities, service charge, meals for mess, advance), and record the owner's
   permission and the visit date.
3. These are entered through the owner flow once it runs on the API (being built now) or through
   Django Admin.
