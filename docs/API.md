# API Reference

All endpoints are under `/api`. JSON in/out. Errors return `{ "error": string }`.

## Orders

### `POST /api/orders`
Create an order and initialize Paystack payment.

**Body**
```json
{
  "customerName": "Ama Mensah",
  "phone": "0241234567",
  "email": "ama@example.com",
  "address": "12 Oxford Street",
  "region": "Ashanti",
  "city": "Kumasi",
  "instructions": "optional",
  "couponCode": "optional",
  "items": [{ "productId": "uuid", "variantId": "uuid?", "quantity": 1 }]
}
```
Prices/stock are **recomputed server-side** — client prices are never trusted.

**Responses**
- `200` `{ authorizationUrl, reference, orderNumber }` → redirect customer to Paystack.
- `503` `{ error, whatsapp: true }` → payments not configured; order saved.
- `400/429` validation or rate-limit errors.

## Payments

### `GET /api/payments/verify?reference=...`
Browser callback from Paystack. Verifies the transaction **server-side** with
Paystack, completes the order idempotently, redirects to `/checkout/callback`.

### `POST /api/webhooks/paystack`
Paystack webhook. Requires valid `x-paystack-signature` (HMAC-SHA512 of raw body
with `PAYSTACK_SECRET_KEY`). Handles `charge.success`, `charge.failed`,
`refund.processed`, `refund.failed/pending`. Idempotent via
`payment_events.provider_event_id`.

## Auth (WhatsApp OTP)

### `POST /api/auth/otp/request`
```json
{ "phone": "0241234567" }
```
Rate-limited (5/phone/10min, 20/IP/10min), 60s resend cooldown, 5-min expiry,
single-use, bcrypt-hashed storage. Returns generic success (no enumeration).
In `NODE_ENV=development` the response includes `devCode` and the code is logged.

### `POST /api/auth/otp/verify`
```json
{ "phone": "0241234567", "code": "123456" }
```
Max 5 attempts. On success creates/finds the profile, issues a 7-day session
cookie (`lx_session`, httpOnly, SameSite=Lax).

### `POST /api/auth/logout`
Revokes the session server-side and clears the cookie.

## Storefront (server-rendered)

| Route | Description |
|---|---|
| `/` | Home: hero, categories, featured, new arrivals, promos |
| `/products` | Listing: `?q=&category=&minPrice=&maxPrice=&inStock=1&sort=&page=` |
| `/products/[slug]` | Detail: gallery, variants, qty, reviews, related |
| `/cart` | Client-side cart (localStorage, synced to DB cart model for logged-in users) |
| `/checkout` | Checkout form → `/api/orders` |
| `/checkout/callback` | Post-payment status page |
| `/track-order?order=&phone=` | Public tracking (order # + phone verification) |
| `/account/*` | Orders, addresses, wishlist (auth required) |
| `/admin/*` | Dashboard, products, orders, customers, settings (admin roles) |

## Roles & permissions

`SUPER_ADMIN` (everything incl. settings, refunds, user management),
`STORE_ADMIN` (products, orders, refunds), `INVENTORY_MANAGER` (products/stock),
`ORDER_MANAGER` (order status), `CUSTOMER_SUPPORT` (read orders/customers),
`CUSTOMER` (own data only). Enforced server-side in `src/lib/auth.ts` +
server actions; every privileged mutation writes an `audit_logs` row.
