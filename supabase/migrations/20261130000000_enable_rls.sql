-- Enable Row Level Security (deny-by-default) on all application tables.
--
-- The Next.js app connects to Postgres as the `postgres` role via Prisma on
-- the server, which bypasses RLS. The Supabase `anon` and `authenticated`
-- roles are used by no application code path — enabling RLS with no policies
-- means any direct client-side access to these tables is denied.
--
-- Apply via: Supabase Dashboard → SQL Editor, or `supabase db push`.
-- Do NOT add FORCE ROW LEVEL SECURITY — that would also restrict `postgres`
-- and break the application.

DO $$
DECLARE
  t text;
  tables text[] := ARRAY[
    'Address', 'AuditLog', 'AuthenticationEvent', 'Cart', 'CartItem',
    'Category', 'Coupon', 'Inventory', 'Notification', 'Order', 'OrderItem',
    'OrderStatusHistory', 'OtpCode', 'Payment', 'PaymentEvent', 'Product',
    'ProductImage', 'ProductVariant', 'Profile', 'ProfileRole', 'Promotion',
    'Review', 'RolePermission', 'Session', 'Setting', 'SupportRequest',
    'Wishlist', 'WishlistItem'
  ];
BEGIN
  FOREACH t IN ARRAY tables LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
  END LOOP;
END $$;

-- Verification query (run manually after applying):
--   SELECT tablename, rowsecurity FROM pg_tables
--   WHERE schemaname = 'public' ORDER BY tablename;
-- Every application table should show rowsecurity = true.
