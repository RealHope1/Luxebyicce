# Deployment Guide — Luxebyicce

Target architecture: **GitHub → Vercel** (app) · **Supabase** (Postgres + Auth + Storage) · **Paystack** (payments) · **Meta WhatsApp Cloud API** (OTP + notifications).

---

## 1. Supabase

1. Create a project at https://supabase.com (pick a region close to Ghana, e.g. `eu-west-1`).
2. **Project Settings → Database → Connection string**: use the **pooler** URI
   (host `aws-N-REGION.pooler.supabase.com`, user `postgres.<ref>`). Do NOT use
   `db.<ref>.supabase.co` — it is IPv6-only and unreachable on most networks.
   - `DATABASE_URL` (Vercel/serverless): **transaction pooler**, port `6543`,
     with `?connection_limit=1&pool_timeout=20&pgbouncer=true`. Required —
     serverless instances otherwise exhaust the 15-client session pooler limit
     (`EMAXCONNSESSION`). `pgbouncer=true` disables Prisma prepared statements.
   - `DATABASE_URL` (local dev/scripts): **session pooler**, port `5432`.
   - `DIRECT_URL` = session pooler URI (migrations only).
3. **Project Settings → API**: copy `Project URL`, `anon` `public` key, and `service_role` key.
4. Apply schema: `npx prisma migrate deploy` (or `migrate dev` locally then commit migrations).
5. Enable RLS (deny-by-default for `anon`/`authenticated` roles): run
   `supabase/migrations/20261130000000_enable_rls.sql` in the Supabase SQL editor.
   The app connects as `postgres`, which bypasses RLS — this is defense-in-depth
   against direct client access.
6. Seed: `npx prisma db seed`.
7. **Storage**: a public bucket named `products` has been created (5MB limit,
   JPG/PNG/WebP/AVIF). Product images can be uploaded via the admin product
   form once `SUPABASE_SERVICE_ROLE_KEY` (`sb_secret_...`) is set. URLs under
   `/images/...` in `public/` also work without storage.
8. **Auth**: the app uses a custom OTP + session flow. **Google sign-in** is
   built in ("Continue with Google" on `/auth/login`, backed by Supabase Auth
   OAuth). To enable it:
   - Supabase Dashboard → Authentication → Providers → **Google** → enable and
     follow the guided setup (it creates the Google OAuth client for you, or
     paste your own Client ID/Secret from Google Cloud Console).
   - Authentication → URL Configuration → add redirect URL
     `https://icceclassic.shop/auth/callback` (and `http://localhost:3000/auth/callback`
     for local dev).
   - No new env vars are needed — it uses the existing
     `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` /
     `SUPABASE_SERVICE_ROLE_KEY`. Admin sign-in via Google still requires the
     account to hold an admin role (enforced server-side in `/api/auth/session`).
   RLS: Prisma connects as `postgres` (bypasses RLS). The migration in step 5
   enables deny-by-default RLS so the `anon`/`authenticated` keys cannot read
   tables directly — the app itself always queries via the server.

## 2. Paystack

1. Create an account at https://paystack.com → switch to **Test mode**.
2. **Settings → API Keys & Webhooks**: copy `Secret key` (`sk_test_...`) and `Public key` (`pk_test_...`).
3. **Settings → API Keys & Webhooks → Webhooks**: set URL to
   `https://<your-domain>/api/webhooks/paystack` and copy the webhook secret if used.
   (Signature verification uses `PAYSTACK_SECRET_KEY` — no separate secret needed.)
4. Enable channels for Ghana: Mobile Money (MTN, Telecel, AT), Card.
5. After testing, switch to **Live mode** keys — only after a full test purchase.

## 3. WhatsApp Cloud API (Meta)

OTP delivery requires an **approved message template** — free-form text only works
inside the 24-hour customer service window.

1. https://developers.facebook.com → create app → add **WhatsApp** product.
2. Get a phone number + `Phone number ID` and a permanent `Access token`
   (System User token with `whatsapp_business_messaging` permission).
3. In **WhatsApp Manager → Message templates**, create an **authentication**
   template (category: Authentication) named e.g. `luxebyicce_otp` with a `{{1}}`
   code parameter and one-tap copy button if desired. Wait for approval.
4. Set env vars: `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`,
   `WHATSAPP_BUSINESS_ACCOUNT_ID`, `WHATSAPP_OTP_TEMPLATE_NAME` (must match exactly).
5. Test numbers can be added in the app dashboard for sandbox testing.

> Cost note: WhatsApp authentication/utility conversations are billed per message
> by Meta. Service conversations (customer-initiated) are free within the window.

## 3b. WhatsApp Ad Campaigns (admin → Ad campaigns)

The ad engine sends interactive product cards (image header + promo body +
SHOP NOW button) to opted-in subscribers via the WhatsApp Cloud API.

**Environment variables**

| Variable | Purpose |
|---|---|
| `WHATSAPP_ACCESS_TOKEN` | Permanent System User token (`whatsapp_business_messaging`) |
| `WHATSAPP_PHONE_NUMBER_ID` | Sender phone number ID |
| `WHATSAPP_BUSINESS_ACCOUNT_ID` | WABA ID (already used elsewhere) |
| `WHATSAPP_APP_SECRET` | Meta app secret — verifies `X-Hub-Signature-256` on the webhook |
| `WHATSAPP_VERIFY_TOKEN` | Any random string you choose — used in the webhook handshake |
| `WHATSAPP_PROMO_TEMPLATE_NAME` | *(optional)* approved marketing template for broadcasts outside the 24h window |
| `OPENAI_API_KEY` / `OPENAI_MODEL` | *(optional)* AI-generated promo copy; template copy is used when unset |
| `CRON_SECRET` | Already required — protects `/api/cron/campaigns` |

**Meta webhook setup**

1. In the Meta app → WhatsApp → Configuration, set the callback URL to
   `https://icceclassic.shop/api/webhooks/whatsapp` and the verify token to
   your `WHATSAPP_VERIFY_TOKEN` value. Subscribe to the `messages` field.
2. The webhook handles inbound `STOP`/`UNSUBSCRIBE`/`END` (opt-out),
   `START`/`SUBSCRIBE` and any other inbound message (opt-in), plus
   `delivered`/`read`/`failed` status receipts which update campaign stats.

**Messaging rules**

- Interactive product cards and free-form text only reach subscribers inside
  the 24-hour customer service window. For cold promotional broadcasts you
  must use an **approved marketing template** — create one in WhatsApp
  Manager (category: Marketing) and set `WHATSAPP_PROMO_TEMPLATE_NAME`.
  Template messages can't carry image headers/buttons, so they are best used
  for the intro broadcast; product cards go to warm subscribers.
- Campaigns are throttled (~3 msg/sec) and batched; `/api/cron/campaigns`
  activates scheduled campaigns and drains in-flight sends within the
  function time budget. Vercel Cron Jobs are **not enabled** in
  `vercel.json` (Hobby plan provisioning issues) — point a free external
  cron (e.g. cron-job.org) at `https://icceclassic.shop/api/cron/campaigns`
  every 5 minutes with header `Authorization: Bearer <CRON_SECRET>`, or
  upgrade to Pro and re-add a `crons` entry. Products already queued in
  an unfinished campaign are skipped automatically (duplicate-ad
  protection).

## 4. Vercel

1. Push the repo to GitHub (already done: `RealHope1/Luxebyicce`).
2. Vercel → **Add New → Project** → import the repo.
3. Framework preset: **Next.js** (auto-detected). Build command `npm run build`,
   output default.
4. **Environment Variables**: add every variable from `.env.example` for
   Production + Preview. Critical ones:
   ```
   DATABASE_URL=postgresql://postgres.<ref>:<pw>@aws-0-eu-west-1.pooler.supabase.com:5432/postgres
   DIRECT_URL=<same as DATABASE_URL>
   NEXT_PUBLIC_SUPABASE_URL=https://<ref>.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=sb_publishable_... (or legacy anon JWT)
   SUPABASE_SERVICE_ROLE_KEY=sb_secret_... (needed for image uploads)
   NEXT_PUBLIC_SITE_URL=https://<your-domain>
   PAYSTACK_SECRET_KEY / NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY
   WHATSAPP_ACCESS_TOKEN / WHATSAPP_PHONE_NUMBER_ID / WHATSAPP_BUSINESS_ACCOUNT_ID / WHATSAPP_OTP_TEMPLATE_NAME
   CRON_SECRET=<long random string>
   ```
5. Deploy. Then configure:
   - `NEXT_PUBLIC_SITE_URL` = `https://<your-domain>` (used for Paystack callbacks).
   - Paystack dashboard webhook URL → `https://<your-domain>/api/webhooks/paystack`.
   - WhatsApp webhook URL → `https://<your-domain>/api/webhooks/whatsapp`
     (verify token = `WHATSAPP_VERIFY_TOKEN`, subscribe to `messages` field).
   - Supabase Auth redirect URLs if Supabase Auth is enabled.
   - **Admin → Settings → Social profiles & Google**: paste Instagram, TikTok,
     Facebook and Google Business Profile URLs — they appear in the footer and
     schema.org `sameAs` for SEO.
   - Project Node.js version: **22.x** (Project Settings → General). Newer
     versions can fail build provisioning on the Hobby plan.
   - `GOOGLE_SITE_VERIFICATION` = token from Google Search Console →
     Settings → Ownership verification. Then submit `sitemap.xml` in GSC.
6. Run `npx prisma migrate deploy` + `npx prisma db seed` against the production
   `DATABASE_URL` (e.g. `vercel env pull` locally, or run from CI).

## 5. Post-deploy checklist

- [ ] `https://<domain>` loads; products render from DB.
- [ ] OTP request → code arrives on WhatsApp → login works.
- [ ] Add to cart → checkout → Paystack test payment completes.
- [ ] Webhook received (Paystack dashboard → Webhooks → logs) and order flips to
      PAYMENT_CONFIRMED; stock decremented.
- [ ] `/track-order` works with order number + phone.
- [ ] Admin login with seeded phone → dashboard stats populate.
- [ ] Vercel env vars set for Production **and** Preview.
- [ ] Switch Paystack to live keys + WhatsApp production number when ready.

## 6. Operations

- **Logs**: Vercel → Deployments → Functions logs; `console.error` used for
  payment/webhook failures (no secrets logged).
- **Backups**: enable Supabase daily backups (Pro) or `pg_dump` cron.
- **Rate limits**: in-memory per instance — for scale, move `src/lib/rate-limit.ts`
  to Upstash Redis (interface is already isolated).
- **Cron**: add a Vercel cron hitting an endpoint with `CRON_SECRET` to expire
  stale pending orders (implementation hook: `src/app/api/cron/expire-orders`).
