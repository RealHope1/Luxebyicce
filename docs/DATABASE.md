# Database Design

PostgreSQL (Supabase) via Prisma. ~30 tables. UUID PKs, `created_at`/`updated_at`
everywhere, FKs with cascade rules, indexes on hot paths.

## Core entities

```
profiles ──< user_roles >── roles (enum)
profiles ──< addresses
profiles ──< orders ──< order_items >── products / product_variants
orders  ──< payments ──< payment_events
orders  ──< order_status_history
products ──< product_images
products ──< product_variants ──< inventory
products ──< reviews >── profiles
profiles ──< wishlist ──< wishlist_items >── products
coupons, promotions, settings, notifications,
support_requests, audit_logs, authentication_events, otp_codes, sessions
```

## Key design decisions

- **Money**: `Decimal(12,2)` — never floats. Paystack amounts stored in major
  units; pesewas conversion only at the API boundary.
- **Order snapshots**: `order_items` stores `name`, `sku`, `unit_price`,
  `line_total` at purchase time — product edits never rewrite history.
- **Payments**: `payments.reference` unique; `payment_events.provider_event_id`
  unique → webhook idempotency. `metadata` JSON for Paystack access codes.
- **Stock**: `products.stock_quantity` (base) + `product_variants.stock`;
  decremented transactionally in `completeSuccessfulPayment`.
- **Cart**: `carts.owner_key` = `user:{profileId}` or `guest:{sessionId}` —
  one cart per owner, works for guests and customers.
- **OTP**: `otp_codes` keyed by phone; bcrypt hash only; attempts/expiry/
  consumedAt enforce single-use.
- **Sessions**: `sessions.token_hash` unique (SHA-256 of cookie token);
  `revokedAt` + `expiresAt` for revocation/expiry.
- **Roles**: `user_roles(profile_id, role)` + `role_permissions(role, permission)`.
- **Settings**: key/value `settings` table drives all business info (no hardcoding).

## Migrations

```bash
npx prisma migrate dev --name <change>   # dev: create + apply
npx prisma migrate deploy                # prod: apply committed migrations
npx prisma migrate status                # verify
```

Migration SQL is generated under `prisma/migrations/`. Keep it versioned;
never edit applied migrations — create a new one.

## Indexes (hot paths)

- `products(category_id, status)`, `(status, is_featured)`, `(price)`
- `orders(profile_id, status)`, `(phone)`, `(status, created_at)`
- `payments(reference)` unique, `(order_id)`, `(status, created_at)`
- `payment_events(provider_event_id)` unique
- `order_items(order_id)`, `reviews(product_id, status)`
- `otp_codes(phone)` unique, `sessions(token_hash)` unique
