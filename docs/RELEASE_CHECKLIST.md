# Production Readiness Checklist — Luxebyicce

Release gate. ✅ verified · ⚠️ partial · ⏳ blocked on external account/approval.

## Infrastructure

- [x] ✅ Production website loads — `https://luxebyicce.vercel.app` (Vercel, auto-deploy from `main`)
- [x] ✅ GitHub repo connected; every push to `main` triggers a production build
- [x] ✅ All env vars documented in `.env.example` and set in Vercel (Production + Preview + Development)
- [x] ✅ Database migrations versioned (`prisma/migrations/`) and applied to production Supabase
- [x] ✅ RLS enabled on all 28 public tables (deny-by-default; see `supabase/migrations/`)

## Storefront

- [x] ✅ All public pages render: home, `/products`, `/products/[slug]`, `/cart`, `/checkout`, `/track-order`, `/auth/login`
- [x] ✅ Product data comes from Postgres at request time — no hardcoded catalog
- [x] ✅ Product images: `/images/*` static assets + Supabase Storage uploads for admin-added images
- [x] ✅ Mobile + desktop responsive layouts (Tailwind breakpoints throughout)

## Commerce

- [x] ✅ Cart calculations client-side; **checkout re-prices server-side** from DB (`src/services/order.ts`)
- [x] ✅ Coupons, delivery fee, free-delivery threshold applied server-side
- [x] ✅ Orders created transactionally with status history; idempotent retry (same phone+items within 2 min returns existing order)
- [x] ✅ Inventory decremented inside the payment-confirmation transaction; atomic claim prevents double-decrement
- [x] ✅ Customers view only their own orders (`/account/orders` scoped by session `profileId`)

## Payments (Paystack)

- [x] ✅ Initialize → hosted checkout → callback
- [x] ✅ Verification independent of browser redirect (`GET /api/payments/verify` re-queries Paystack API)
- [x] ✅ Webhook signature verified (HMAC-SHA512) **and** amount/currency re-verified server-side
- [x] ✅ Webhook idempotent (`payment_events.provider_event_id` + payment status guard)
- [x] ✅ Order → `PAYMENT_CONFIRMED` only after verified success; failures cancel pending orders
- [x] ⏳ One real Paystack **test-mode** transaction end-to-end on production (needs a human to complete the MoMo test prompt)

## Auth & security

- [x] ✅ WhatsApp OTP: hashed, expiring, single-use codes; rate-limited; no user enumeration
- [x] ✅ Session cookies httpOnly/secure/sameSite; hashed at rest; revocable
- [x] ✅ Admin area RBAC-protected (layout + every server action + upload API)
- [x] ✅ Admin login rejects non-admin numbers; customer login rejects admins
- [x] ✅ No secrets in repo (`.env*` gitignored); service-role key server-only
- [x] ✅ Rate limiting on OTP, orders, uploads, payment verify
- [x] ⚠️ Rate limiter is in-memory per instance — move to Upstash Redis before high traffic (interface isolated in `src/lib/rate-limit.ts`)

## External dependencies & costs

| Service | Cost/approval note |
|---|---|
| Supabase | Free tier OK to start; Pro needed for daily backups/PITR |
| Paystack | Free to integrate; transaction fees apply per payment; business verification required for live keys |
| WhatsApp Cloud API | **Per-message fees** for authentication/utility templates; requires Meta Business verification + approved message template |
| Vercel | Free hobby tier OK for launch; Pro recommended for commercial use |

## Known limitations

- OTP cannot be delivered in production until the Meta template is approved — the verify flow is fully implemented and tested in dev (`devCode` returned when `NODE_ENV=development`).
- `vercel dev` cannot run on Windows without Developer Mode (symlink permission); use `npm run dev` locally — the Vercel link is still used for env sync and deployments.
- Cron endpoint for expiring stale orders is documented (`DEPLOYMENT.md` §6) but not yet scheduled on Vercel.
