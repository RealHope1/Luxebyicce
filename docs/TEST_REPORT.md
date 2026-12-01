# Test Report — Luxebyicce

Date: 2026-11-30 · Scope: automated tests, manual verification, production deployment.

## Automated tests

`npm test` (Vitest) — **9/9 passing** (`tests/unit.test.ts`):

| Area | Coverage |
|---|---|
| Phone normalization/validation | Ghana local (`024…`), international (`+233…`), `233…` formats; rejects invalid |
| Paystack webhook signature | Valid HMAC-SHA512 accepted; tampered body, wrong secret, non-hex rejected |
| Order number generation | `LB-` prefix, uniqueness |
| Currency formatting | GHS formatting |
| Checkout schema | Valid order accepted; empty cart, bad phone, missing name rejected |

`npm run lint` — **0 errors** (12 unused-variable warnings, non-blocking).
`npm run build` — production build passes (TypeScript + page data collection).

## Verified manually / in production

| Check | Result |
|---|---|
| Production site loads | ✅ `https://luxebyicce.vercel.app` (Vercel project `luxebyicce`) |
| Storefront pages render DB products | ✅ `/`, `/products`, product detail — prices in GH₵ from Postgres |
| DB connectivity from serverless | ✅ Transaction pooler `:6543` + `connection_limit=1&pgbouncer=true` |
| RLS enabled on all 28 tables | ✅ Verified via `pg_tables.rowsecurity` — deny-by-default for `anon`/`authenticated`; app uses `postgres` role |
| Admin API authorization | ✅ `/api/admin/upload` and all admin server actions call `requireAdmin()` |
| Customer order scoping | ✅ `/account/orders` filters by `profileId` of session |
| Webhook signature verification | ✅ HMAC-SHA512 checked before processing; amount/currency re-verified via Paystack API |
| Payment idempotency | ✅ `payment_events.provider_event_id` dedupe + atomic `updateMany` status claim prevents double stock decrement |
| OTP security | ✅ Hashed codes, 5-min expiry, single-use, 5-attempt lock, 60s resend cooldown, IP+phone rate limits, generic responses (no enumeration) |
| Session security | ✅ httpOnly + secure + sameSite=lax cookies, hashed token storage, 7-day expiry, revocation |

## Blocked on external accounts (documented, not faked)

| Item | Status | What's needed |
|---|---|---|
| WhatsApp OTP delivery (production) | ⏳ Code complete; needs approved Meta template | Meta app + `luxebyicce_otp` authentication template approved; set `WHATSAPP_*` env vars. Until then OTP verify works but codes can't be delivered in production. |
| Paystack live test transaction | ⏳ Keys configured (test) | Complete one real test checkout on the live site with a MoMo test number; confirm webhook log in Paystack dashboard. |
| Supabase Storage uploads | ⚠️ Bucket `products` exists | Needs `SUPABASE_SERVICE_ROLE_KEY` (`sb_secret_…`) in Vercel env — set; verify first admin upload. |

## Reproduce

```bash
npm install
cp .env.example .env.local   # fill values (see DEPLOYMENT.md)
npx prisma migrate deploy && npx prisma db seed
npm run dev                  # http://localhost:3000
npm test && npm run lint && npm run build
```
