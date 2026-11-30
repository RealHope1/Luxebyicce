import { prisma } from "@/lib/prisma";
import { requireCustomer } from "@/lib/auth";
import { formatCurrency } from "@/lib/utils";
import Link from "next/link";

export const dynamic = "force-dynamic";
export const metadata = { title: "My account" };

export default async function AccountOverviewPage() {
  const profile = await requireCustomer();
  const [orders, addresses, wishlist] = await Promise.all([
    prisma.order.findMany({ where: { profileId: profile.id }, orderBy: { createdAt: "desc" }, take: 5 }),
    prisma.address.findMany({ where: { profileId: profile.id } }),
    prisma.wishlist.findUnique({ where: { profileId: profile.id }, include: { items: { include: { product: { include: { images: { take: 1 } } } } } } }),
  ]);

  const totalSpent = orders
    .filter((o) => !["CANCELLED", "REFUNDED"].includes(o.status))
    .reduce((s, o) => s + Number(o.total), 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-ink">Hello{profile.fullName ? `, ${profile.fullName.split(" ")[0]}` : ""} 👋</h1>
        <p className="text-[13px] text-muted mt-1">Here&apos;s what&apos;s happening with your account.</p>
      </div>

      <div className="grid sm:grid-cols-3 gap-4">
        <StatCard label="Total orders" value={String(orders.length)} />
        <StatCard label="Total spent" value={formatCurrency(totalSpent)} />
        <StatCard label="Saved items" value={String(wishlist?.items.length ?? 0)} />
      </div>

      <section className="bg-white rounded-2xl border border-blush-100 p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-extrabold text-ink">Recent orders</h2>
          <Link href="/account/orders" className="text-[12px] font-bold text-blush-700 hover:underline">View all</Link>
        </div>
        {orders.length === 0 ? (
          <p className="text-[13px] text-muted">No orders yet. <Link href="/products" className="text-blush-700 font-bold">Start shopping</Link>.</p>
        ) : (
          <div className="divide-y divide-blush-50">
            {orders.map((o) => (
              <Link key={o.id} href={`/account/orders/${o.orderNumber}`} className="flex items-center justify-between py-3 hover:bg-blush-50/50 -mx-2 px-2 rounded-lg transition">
                <div>
                  <p className="text-[13px] font-bold text-ink">{o.orderNumber}</p>
                  <p className="text-[11px] text-muted">{o.createdAt.toLocaleDateString("en-GH", { day: "numeric", month: "short", year: "numeric" })}</p>
                </div>
                <div className="text-right">
                  <p className="text-[13px] font-bold text-blush-700">{formatCurrency(Number(o.total), o.currency)}</p>
                  <p className="text-[10px] font-bold text-muted uppercase">{o.status.toLowerCase().replace(/_/g, " ")}</p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      <section className="bg-white rounded-2xl border border-blush-100 p-6">
        <h2 className="font-extrabold text-ink mb-4">Delivery addresses</h2>
        {addresses.length === 0 ? (
          <p className="text-[13px] text-muted">No saved addresses yet. <Link href="/account/addresses" className="text-blush-700 font-bold">Add one</Link>.</p>
        ) : (
          <div className="grid sm:grid-cols-2 gap-3">
            {addresses.slice(0, 4).map((a) => (
              <div key={a.id} className="border border-blush-100 rounded-xl p-4 text-[13px]">
                <p className="font-bold text-ink">{a.label} {a.isDefault && <span className="text-[10px] text-blush-600">(default)</span>}</p>
                <p className="text-muted mt-1">{a.address}, {a.city}, {a.region}</p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-white rounded-2xl border border-blush-100 p-5">
      <p className="text-[10px] font-bold tracking-[0.16em] text-muted uppercase">{label}</p>
      <p className="mt-1.5 text-2xl font-extrabold text-ink">{value}</p>
    </div>
  );
}
