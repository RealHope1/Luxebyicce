# Luxebyicce — Fashion E-Commerce Platform

A full-stack online store for **Luxebyicce**, a fashion retail business in Kumasi, Ghana.
Customers browse products, check out, and pay via **Paystack** (MTN MoMo, Telecel Cash, AT Money, Visa/Mastercard). Orders are tracked by customers and managed through an admin dashboard. Sign-in uses **WhatsApp OTP** — no passwords.

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4 |
| Backend | Next.js Route Handlers + Server Actions |
| Database | PostgreSQL on Supabase (Prisma ORM) |
| Auth | Custom WhatsApp OTP → session cookies (Supabase-ready) |
| Payments | Paystack (initialize / verify / webhook / refund) |
| Messaging | Meta WhatsApp Cloud API |
| Hosting | Vercel |

## Quick start

```bash
# 1. Install
npm install

# 2. Configure environment
cp .env.example .env.local   # fill in values (see DEPLOYMENT.md)

# 3. Set up the database
npx prisma migrate dev --name init
npx prisma db seed           # categories, sample products, admin user
npx prisma generate

# 4. Run
npm run dev                  # http://localhost:3000
```

Admin login: **`/admin/login`** with phone `0247559387` (SUPER_ADMIN). Customer
login: **`/auth/login`** — admins are rejected there unless they use the admin
page; non-admins are rejected from `/admin/login`. The OTP is sent via WhatsApp;
in development it is shown on screen / returned as `devCode`.

## Current configuration status

| Integration | Status |
|---|---|
| PostgreSQL (Supabase) | ✅ Connected — pooler `aws-0-eu-west-1`, schema pushed, seeded |
| Paystack | ✅ Live keys configured (`.env.local`) — set webhook + callback URLs in dashboard |
| Supabase Storage | ⚠️ `products` bucket created — needs `SUPABASE_SERVICE_ROLE_KEY` (`sb_secret_...`) for uploads |
| Supabase Auth | ⬜ Optional — app uses custom OTP sessions (works without it) |
| WhatsApp Cloud API | ⬜ Pending Meta app + approved `luxebyicce_otp` template |
| Vercel | ⬜ Add env vars (see DEPLOYMENT.md) + redeploy |

## Project structure

```
src/
  app/
    (storefront)/            # home, products, cart, checkout, track-order
    account/                 # customer dashboard (orders, addresses, wishlist)
    admin/                   # admin dashboard (RBAC-protected)
    api/                     # orders, payments/verify, webhooks/paystack, auth/otp
  components/                # UI components
  lib/                       # env, prisma, supabase, paystack, whatsapp, security, auth
  services/                  # order + payment business logic
prisma/
  schema.prisma              # full data model (~30 tables)
  seed.ts                    # dev seed
supabase/
  migrations/                # SQL migrations (see note below)
tests/                       # Vitest unit tests
```

## Key flows

- **Checkout** → `POST /api/orders` re-prices everything server-side from the DB,
  creates a pending order + payment, returns the Paystack authorization URL.
- **Payment confirmation** → Paystack webhook `POST /api/webhooks/paystack`
  (HMAC-SHA512 signature verified, amount/currency re-verified via Paystack API,
  idempotent via `payment_events.provider_event_id`). `GET /api/payments/verify`
  handles the browser callback independently.
- **OTP auth** → `POST /api/auth/otp/request` (rate-limited, hashed codes, 5-min
  expiry, 60s resend cooldown, single-use) → WhatsApp template →
  `POST /api/auth/otp/verify` → session cookie (7 days, revocable).

## Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Dev server |
| `npm run build` | Production build |
| `npm run lint` | ESLint |
| `npm test` | Vitest unit tests |
| `npx prisma migrate dev` | Create/apply migrations |
| `npx prisma db seed` | Seed dev data |
| `npx prisma studio` | DB browser |

## Documentation

- `DEPLOYMENT.md` — GitHub → Vercel → Supabase → Paystack → WhatsApp setup
- `docs/API.md` — API endpoint reference
- `docs/SECURITY.md` — security model
- `docs/DATABASE.md` — schema relationships

## Environment

See `.env.example`. **Never commit `.env.local` or real credentials.**
Integrations degrade gracefully: without Paystack keys checkout saves the order and
shows a WhatsApp fallback; without WhatsApp credentials OTP codes are logged in dev.
