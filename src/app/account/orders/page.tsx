import { prisma } from "@/lib/prisma";
import { requireCustomer } from "@/lib/auth";
import { formatCurrency } from "@/lib/utils";
import Link from "next/link";

export const dynamic = "force-dynamic";
export const metadata = { title: "My orders" };

export default async function OrdersPage() {
  const profile = await requireCustomer();
  const orders = await prisma.order.findMany({
    where: { profileId: profile.id },
    orderBy: { createdAt: "desc" },
    include: { items: true },
  });

  return (
    <div>
      <h1 className="text-2xl font-extrabold text-ink">My orders</h1>
      {orders.length === 0 ? (
        <div className="mt-6 bg-white rounded-2xl border border-blush-100 p-10 text-center">
          <p className="text-muted text-sm">No orders yet.</p>
          <Link href="/products" className="inline-block mt-4 bg-blush-700 text-white font-bold text-sm px-6 py-3 rounded-full">Start shopping</Link>
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          {orders.map((o) => (
            <Link key={o.id} href={`/account/orders/${o.orderNumber}`} className="block bg-white rounded-2xl border border-blush-100 p-5 hover:shadow-card transition">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-bold text-ink">{o.orderNumber}</p>
                  <p className="text-[12px] text-muted mt-0.5">
                    {o.createdAt.toLocaleDateString("en-GH", { day: "numeric", month: "short", year: "numeric" })} · {o.items.length} item(s)
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-extrabold text-blush-700">{formatCurrency(Number(o.total), o.currency)}</p>
                  <span className="text-[10px] font-bold uppercase text-muted">{o.status.toLowerCase().replace(/_/g, " ")}</span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
