# Security Model

## Secrets
- All credentials live in env vars (`.env.local` locally, Vercel env in prod).
  `.env*` is gitignored; `.env.example` contains placeholders only.
- `SUPABASE_SERVICE_ROLE_KEY`, `PAYSTACK_SECRET_KEY`, `WHATSAPP_ACCESS_TOKEN`
  are server-only — never imported into client components (`"use client"`).

## Authentication
- Passwordless WhatsApp OTP: 6-digit codes, bcrypt-hashed at rest, 5-minute
  expiry, single-use (`consumedAt`), max 5 verify attempts, 60s resend cooldown.
- Rate limits: OTP request 5/phone/10min + 20/IP/10min; verify 15/IP/10min;
  orders 10/IP/min (`src/lib/rate-limit.ts` — swap for Redis at scale).
- Sessions: 48-byte random token; only its SHA-256 hash is stored (`sessions`
  table); 7-day expiry; revocable (`revokedAt`); `suspended` profiles rejected.
  Cookie: httpOnly, Secure (prod), SameSite=Lax.
- Enumeration resistance: OTP request returns a generic message regardless of
  whether the number is registered; verify errors are uniform.
- All auth events logged to `authentication_events` (phone, event, IP, UA).

## Payments
- Client never sends amounts — the server recomputes from DB prices.
- Paystack: transaction initialized server-side with `PAYSTACK_SECRET_KEY`;
  success requires **independent** `transaction/verify` (webhook AND callback),
  checking status + exact amount (pesewas) + currency + reference.
- Webhook: HMAC-SHA512 signature over the **raw body**, `timingSafeEqual`
  comparison; idempotent via unique `payment_events.provider_event_id`.
- Payment references are unique; orders deduplicated (same phone+items within
  2 min returns the existing pending order).
- Inventory decremented inside a transaction only after verified payment.
- No card data ever touches our servers (Paystack hosted checkout).

## Authorization
- RBAC via `user_roles` + `role_permissions`; checked on every server action
  and admin page (`requireAdmin`, `hasRole`) — hiding UI is never the control.
- Customers can only read their own rows (`profileId` checks in account pages;
  public tracking requires order number **and** phone match).
- Prisma connects as the DB owner; if exposing Supabase anon access, enable RLS
  policies per table (schema is designed for it).

## Web & transport
- HTTPS enforced by Vercel; secure headers recommended in `next.config.ts`.
- Zod validation on every API input; parameterized queries via Prisma (no SQLi).
- React escaping prevents XSS; no `dangerouslySetInnerHTML` with user data.
- File uploads: product images are URL-based (Supabase Storage recommended);
  if direct upload is added, validate MIME/size and use signed URLs.
- Audit trail: `audit_logs` records admin mutations (actor, action, entity, IP).
- Errors return generic messages; details go to server logs only.

## Known follow-ups
- Move rate limiter to Redis for multi-instance correctness.
- Add CSRF tokens for cookie-authenticated mutations if SameSite=Lax proves
  insufficient (Server Actions have built-in origin checks in Next.js).
- Enable Supabase RLS + migrate app queries to the anon client for defense in depth.
- Add Playwright E2E + payment sandbox tests before production launch.
