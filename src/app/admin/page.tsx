import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { formatCurrency } from "@/lib/utils";
import { requireAdmin } from "@/lib/auth";
import {
  Banknote, ShoppingCart, Clock, Users, CheckCircle2, XCircle,
  Package, AlertTriangle, ArrowRight,
} from "lucide-react";

export const dynamic = "force-dynamic";

const STATUS_COLORS: Record<string, string> = {
  PENDING_PAYMENT: "#f59e0b",
  PAYMENT_CONFIRMED: "#3b82f6",
  PROCESSING: "#8b5cf6",
  SHIPPED: "#06b6d4",
  DELIVERED: "#10b981",
  CANCELLED: "#ef4444",
  REFUNDED: "#64748b",
};

export default async function AdminDashboardPage() {
  await requireAdmin();

  const now = new Date();
  const todayStart = new Date(now); todayStart.setHours(0, 0, 0, 0);
  const thirtyDaysAgo = new Date(now); thirtyDaysAgo.setDate(now.getDate() - 29); thirtyDaysAgo.setHours(0, 0, 0, 0);

  const [revenue, orderCount, pendingOrders, successPayments, failedPayments, customerCount, lowStock, recentOrders, topProducts,
    statusGroups, todayPayments, last30Payments, productCount] = await Promise.all([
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
    prisma.order.groupBy({ by: ["status"], _count: { _all: true } }),
    prisma.payment.aggregate({
      _sum: { amount: true },
      _count: { _all: true },
      where: { status: "SUCCESS", paidAt: { gte: todayStart } },
    }),
    prisma.payment.findMany({
      where: { status: "SUCCESS", paidAt: { gte: thirtyDaysAgo } },
      select: { amount: true, paidAt: true },
    }),
    prisma.product.count({ where: { status: "ACTIVE" } }),
  ]);

  // Bucket last-30-day revenue by day.
  const days: { label: string; total: number }[] = [];
  for (let d = 29; d >= 0; d--) {
    const day = new Date(now); day.setDate(now.getDate() - d); day.setHours(0, 0, 0, 0);
    days.push({ label: day.toLocaleDateString("en-GB", { day: "numeric", month: "short" }), total: 0 });
  }
  const dayIndex = new Map(days.map((d, i) => [new Date(thirtyDaysAgo.getTime() + i * 86400000).toDateString(), i]));
  for (const p of last30Payments) {
    if (!p.paidAt) continue;
    const idx = dayIndex.get(new Date(p.paidAt).toDateString());
    if (idx != null) days[idx].total += Number(p.amount);
  }
  const maxDay = Math.max(...days.map((d) => d.total), 1);

  const totalStatus = statusGroups.reduce((n, g) => n + g._count._all, 0) || 1;

  return (
    <div className="space-y-6">
      {/* Today's snapshot */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <Stat icon={Banknote} label="Revenue today" value={formatCurrency(Number(todayPayments._sum.amount ?? 0))} />
        <Stat icon={CheckCircle2} label="Paid today" value={String(todayPayments._count._all)} />
        <Stat icon={ShoppingCart} label="Total orders" value={String(orderCount)} />
        <Stat icon={Clock} label="Awaiting payment" value={String(pendingOrders)} highlight={pendingOrders > 0} />
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
        <Stat icon={Banknote} label="All-time revenue" value={formatCurrency(Number(revenue._sum.amount ?? 0))} />
        <Stat icon={CheckCircle2} label="Successful payments" value={String(successPayments)} />
        <Stat icon={XCircle} label="Failed payments" value={String(failedPayments)} />
        <Stat icon={Users} label="Customers" value={String(customerCount)} />
        <Stat icon={Package} label="Products live" value={String(productCount)} />
        <Stat icon={AlertTriangle} label="Low stock" value={String(lowStock.length)} highlight={lowStock.length > 0} />
      </div>

      {/* Revenue chart */}
      <section className="bg-white rounded-2xl border border-blush-100 p-6">
        <div className="flex items-center justify-between mb-5">
          <h2 className="font-extrabold text-ink">Revenue — last 30 days</h2>
          <span className="text-[11px] font-bold text-muted uppercase tracking-wider">{formatCurrency(days.reduce((n, d) => n + d.total, 0))} total</span>
        </div>
        <div className="flex items-end gap-[3px] h-40">
          {days.map((d, i) => (
            <div key={i} className="flex-1 flex flex-col justify-end h-full group relative">
              <div
                className="w-full rounded-t-md bg-gradient-to-t from-blush-600 to-blush-400 group-hover:from-blush-700 group-hover:to-blush-500 transition-all"
                style={{ height: `${Math.max((d.total / maxDay) * 100, d.total > 0 ? 4 : 1)}%`, opacity: d.total > 0 ? 1 : 0.15 }}
              />
              <div className="absolute -top-9 left-1/2 -translate-x-1/2 hidden group-hover:block bg-plum-900 text-white text-[10px] font-bold px-2 py-1 rounded-md whitespace-nowrap z-10">
                {d.label}: {formatCurrency(d.total)}
              </div>
            </div>
          ))}
        </div>
        <div className="flex justify-between mt-2 text-[9px] text-muted font-semibold">
          <span>{days[0]?.label}</span><span>{days[days.length - 1]?.label}</span>
        </div>
      </section>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Order status breakdown */}
        <section className="bg-white rounded-2xl border border-blush-100 p-6">
          <h2 className="font-extrabold text-ink mb-4">Orders by status</h2>
          <div className="space-y-3">
            {statusGroups.sort((a, b) => b._count._all - a._count._all).map((g) => {
              const pct = Math.round((g._count._all / totalStatus) * 100);
              return (
                <div key={g.status}>
                  <div className="flex justify-between text-[12px] mb-1">
                    <span className="font-semibold text-[#5c4350]">{g.status.toLowerCase().replace(/_/g, " ")}</span>
                    <span className="font-bold text-ink">{g._count._all} · {pct}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-blush-50 overflow-hidden">
                    <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, background: STATUS_COLORS[g.status] ?? "#cf5f7f" }} />
                  </div>
                </div>
              );
            })}
            {statusGroups.length === 0 && <p className="text-[13px] text-muted">No orders yet.</p>}
          </div>
        </section>

        {/* Best sellers */}
        <section className="bg-white rounded-2xl border border-blush-100 p-6">
          <h2 className="font-extrabold text-ink mb-4">Best sellers</h2>
          <div className="space-y-2.5">
            {topProducts.map((p, i) => (
              <div key={p.id} className="flex items-center justify-between text-[13px] py-1">
                <span className="text-[#5c4350] truncate pr-3"><span className="text-muted font-bold mr-2">{i + 1}.</span>{p.name}</span>
                <span className="font-bold text-blush-700 shrink-0">{p.soldCount} sold</span>
              </div>
            ))}
            {topProducts.length === 0 && <p className="text-[13px] text-muted">No sales yet.</p>}
          </div>
        </section>

        {/* Low stock */}
        <section className="bg-white rounded-2xl border border-blush-100 p-6">
          <h2 className="font-extrabold text-ink mb-4">Low stock alerts</h2>
          <div className="space-y-2">
            {lowStock.map((p) => (
              <div key={p.id} className="flex items-center justify-between text-[13px] py-1">
                <span className="text-[#5c4350] truncate pr-3">{p.name}</span>
                <span className={`font-bold shrink-0 ${p.stockQuantity <= 0 ? "text-red-600" : "text-amber-600"}`}>{p.stockQuantity} left</span>
              </div>
            ))}
            {lowStock.length === 0 && <p className="text-[13px] text-muted">All products well stocked.</p>}
          </div>
          <Link href="/admin/products" className="mt-4 inline-flex items-center gap-1 text-[12px] font-bold text-blush-700 hover:text-blush-800">
            Manage inventory <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </section>
      </div>

      {/* Recent orders */}
      <section className="bg-white rounded-2xl border border-blush-100 p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-extrabold text-ink">Recent orders</h2>
          <Link href="/admin/orders" className="text-[12px] font-bold text-blush-700 hover:text-blush-800 flex items-center gap-1">
            View all <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-[13px]">
            <thead>
              <tr className="text-left text-[10px] font-bold tracking-[0.14em] text-muted uppercase border-b border-blush-100">
                <th className="pb-2 pr-4">Order</th>
                <th className="pb-2 pr-4">Customer</th>
                <th className="pb-2 pr-4">Total</th>
                <th className="pb-2 pr-4">Payment</th>
                <th className="pb-2">Status</th>
              </tr>
            </thead>
            <tbody>
              {recentOrders.map((o) => (
                <tr key={o.id} className="border-b border-blush-50 last:border-0 hover:bg-blush-50/50">
                  <td className="py-2.5 pr-4">
                    <Link href={`/admin/orders/${o.id}`} className="font-bold text-blush-700 hover:underline">{o.orderNumber}</Link>
                  </td>
                  <td className="py-2.5 pr-4 text-[#5c4350]">{o.customerName}</td>
                  <td className="py-2.5 pr-4 font-bold text-ink">{formatCurrency(Number(o.total), o.currency)}</td>
                  <td className="py-2.5 pr-4 text-muted">{o.payments[0]?.status?.toLowerCase() ?? "—"}</td>
                  <td className="py-2.5">
                    <span className="inline-block text-[10px] font-bold uppercase px-2 py-1 rounded-full" style={{ background: `${STATUS_COLORS[o.status] ?? "#cf5f7f"}18`, color: STATUS_COLORS[o.status] ?? "#cf5f7f" }}>
                      {o.status.toLowerCase().replace(/_/g, " ")}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {recentOrders.length === 0 && <p className="text-[13px] text-muted py-4">No orders yet.</p>}
        </div>
      </section>
    </div>
  );
}

function Stat({ icon: Icon, label, value, highlight }: { icon: React.ComponentType<{ className?: string }>; label: string; value: string; highlight?: boolean }) {
  return (
    <div className="bg-white rounded-2xl border border-blush-100 p-5 hover:shadow-card hover:-translate-y-0.5 transition-all duration-300">
      <div className="flex items-center gap-2.5">
        <span className={`w-8 h-8 rounded-xl grid place-items-center ${highlight ? "bg-blush-100 text-blush-700" : "bg-blush-50 text-blush-600"}`}>
          <Icon className="w-4 h-4" />
        </span>
        <p className="text-[10px] font-bold tracking-[0.14em] text-muted uppercase leading-tight">{label}</p>
      </div>
      <p className={`mt-2.5 text-xl font-extrabold ${highlight ? "text-blush-600" : "text-ink"}`}>{value}</p>
    </div>
  );
}
