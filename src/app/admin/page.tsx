import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { formatCurrency } from "@/lib/utils";
import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  await requireAdmin();

  const [revenue, orderCount, pendingOrders, successPayments, failedPayments, customerCount, lowStock, recentOrders, topProducts] =
    await Promise.all([
      prisma.payment.aggregate({ _sum: { amount: true }, where: { status: "SUCCESS" } }),
      prisma.order.count(),
      prisma.order.count({ where: { status: "PENDING_PAYMENT" } }),
      prisma.payment.count({ where: { status: "SUCCESS" } }),
      prisma.payment.count({ where: { status: "FAILED" } }),
      prisma.profile.count({ where: { roles: { some: { role: "CUSTOMER" } } } }),
      prisma.product.findMany({
        where: { status: "ACTIVE", stockQuantity: { lte: 5 } },
        select: { id: true, name: true, stockQuantity: true },
        orderBy: { stockQuantity: "asc" },
        take: 8,
      }),
      prisma.order.findMany({
        orderBy: { createdAt: "desc" },
        take: 8,
        include: { payments: { select: { status: true } } },
      }),
      prisma.product.findMany({
        where: { status: "ACTIVE" },
        orderBy: { soldCount: "desc" },
        take: 5,
        select: { id: true, name: true, soldCount: true },
      }),
    ]);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <Stat label="Total revenue" value={formatCurrency(Number(revenue._sum.amount ?? 0))} />
        <Stat label="Total orders" value={String(orderCount)} />
        <Stat label="Pending orders" value={String(pendingOrders)} highlight={pendingOrders > 0} />
        <Stat label="Customers" value={String(customerCount)} />
        <Stat label="Successful payments" value={String(successPayments)} />
        <Stat label="Failed payments" value={String(failedPayments)} />
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <section className="bg-white rounded-2xl border border-blush-100 p-6">
          <h2 className="font-extrabold text-ink mb-4">Recent orders</h2>
          <div className="space-y-2.5">
            {recentOrders.map((o) => (
              <Link key={o.id} href={`/admin/orders/${o.id}`} className="flex items-center justify-between text-[13px] py-1.5 hover:bg-blush-50/50 -mx-2 px-2 rounded-lg">
                <span className="font-bold text-ink">{o.orderNumber}</span>
                <span className="text-muted">{o.customerName}</span>
                <span className="font-bold text-blush-700">{formatCurrency(Number(o.total), o.currency)}</span>
                <span className="text-[10px] font-bold uppercase text-muted">{o.status.toLowerCase().replace(/_/g, " ")}</span>
              </Link>
            ))}
            {recentOrders.length === 0 && <p className="text-[13px] text-muted">No orders yet.</p>}
          </div>
        </section>

        <div className="space-y-6">
          <section className="bg-white rounded-2xl border border-blush-100 p-6">
            <h2 className="font-extrabold text-ink mb-4">Best sellers</h2>
            {topProducts.map((p, i) => (
              <div key={p.id} className="flex items-center justify-between text-[13px] py-1.5">
                <span className="text-[#5c4350]"><span className="text-muted font-bold mr-2">{i + 1}.</span>{p.name}</span>
                <span className="font-bold text-blush-700">{p.soldCount} sold</span>
              </div>
            ))}
            {topProducts.length === 0 && <p className="text-[13px] text-muted">No sales yet.</p>}
          </section>

          <section className="bg-white rounded-2xl border border-blush-100 p-6">
            <h2 className="font-extrabold text-ink mb-4">Low stock alerts</h2>
            {lowStock.map((p) => (
              <div key={p.id} className="flex items-center justify-between text-[13px] py-1.5">
                <span className="text-[#5c4350]">{p.name}</span>
                <span className={`font-bold ${p.stockQuantity <= 0 ? "text-red-600" : "text-amber-600"}`}>{p.stockQuantity} left</span>
              </div>
            ))}
            {lowStock.length === 0 && <p className="text-[13px] text-muted">All products well stocked.</p>}
          </section>
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <div className="bg-white rounded-2xl border border-blush-100 p-5">
      <p className="text-[10px] font-bold tracking-[0.16em] text-muted uppercase">{label}</p>
      <p className={`mt-1.5 text-xl font-extrabold ${highlight ? "text-blush-600" : "text-ink"}`}>{value}</p>
    </div>
  );
}
