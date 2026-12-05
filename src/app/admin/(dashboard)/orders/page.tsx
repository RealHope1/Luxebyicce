import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { formatCurrency } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin · Orders" };

export default async function AdminOrdersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  await requireAdmin();
  const sp = await searchParams;
  const status = sp.status;
  const q = sp.q?.trim();

  const orders = await prisma.order.findMany({
    where: {
      ...(status ? { status: status as never } : {}),
      ...(q
        ? {
            OR: [
              { orderNumber: { contains: q, mode: "insensitive" } },
              { customerName: { contains: q, mode: "insensitive" } },
              { phone: { contains: q } },
            ],
          }
        : {}),
    },
    orderBy: { createdAt: "desc" },
    take: 100,
    include: { items: { select: { id: true } }, payments: { select: { status: true } } },
  });

  const statuses = ["PENDING_PAYMENT", "PAYMENT_CONFIRMED", "PROCESSING", "READY_FOR_DISPATCH", "SHIPPED", "OUT_FOR_DELIVERY", "DELIVERED", "CANCELLED", "REFUNDED"];

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <form className="flex gap-2">
          <input name="q" defaultValue={q ?? ""} placeholder="Search order #, name, phone…" className="rounded-full border border-blush-200 bg-white px-4 py-2 text-[13px] outline-none focus:border-blush-400 w-64" />
          {status && <input type="hidden" name="status" value={status} />}
          <button className="bg-ink text-white text-[12px] font-bold px-4 py-2 rounded-full">Search</button>
        </form>
        <div className="flex gap-1.5 flex-wrap">
          <StatusChip href="/admin/orders" label="All" active={!status} />
          {statuses.map((s) => (
            <StatusChip key={s} href={`/admin/orders?status=${s}`} label={s.toLowerCase().replace(/_/g, " ")} active={status === s} />
          ))}
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-blush-100 overflow-x-auto">
        <table className="w-full text-[13px]">
          <thead className="bg-blush-50 text-left text-[10px] font-bold tracking-[0.14em] uppercase text-muted">
            <tr>
              <th className="px-5 py-3">Order</th>
              <th className="px-5 py-3">Customer</th>
              <th className="px-5 py-3">Items</th>
              <th className="px-5 py-3">Total</th>
              <th className="px-5 py-3">Payment</th>
              <th className="px-5 py-3">Status</th>
              <th className="px-5 py-3">Date</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-blush-50">
            {orders.map((o) => (
              <tr key={o.id} className="hover:bg-blush-50/40">
                <td className="px-5 py-3">
                  <Link href={`/admin/orders/${o.id}`} className="font-bold text-blush-700 hover:underline">{o.orderNumber}</Link>
                </td>
                <td className="px-5 py-3">
                  <p className="font-semibold text-ink">{o.customerName}</p>
                  <p className="text-[11px] text-muted">{o.phone}</p>
                </td>
                <td className="px-5 py-3 text-muted">{o.items.length}</td>
                <td className="px-5 py-3 font-bold">{formatCurrency(Number(o.total), o.currency)}</td>
                <td className="px-5 py-3 text-[11px] font-bold uppercase text-muted">{o.payments[0]?.status.toLowerCase() ?? "—"}</td>
                <td className="px-5 py-3">
                  <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full ${statusColor(o.status)}`}>{o.status.toLowerCase().replace(/_/g, " ")}</span>
                </td>
                <td className="px-5 py-3 text-muted text-[12px]">{o.createdAt.toLocaleDateString("en-GH")}</td>
              </tr>
            ))}
            {orders.length === 0 && <tr><td colSpan={7} className="px-5 py-10 text-center text-muted">No orders found.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function StatusChip({ href, label, active }: { href: string; label: string; active: boolean }) {
  return (
    <Link href={href} className={`text-[11px] font-bold px-3 py-1.5 rounded-full border transition ${active ? "bg-blush-700 text-white border-blush-700" : "bg-white text-[#5c4350] border-blush-200 hover:border-blush-400"}`}>
      {label}
    </Link>
  );
}

export function statusColor(status: string) {
  if (status === "DELIVERED") return "bg-green-100 text-green-700";
  if (status === "CANCELLED" || status === "REFUNDED") return "bg-red-100 text-red-600";
  if (status === "PENDING_PAYMENT") return "bg-amber-100 text-amber-700";
  return "bg-blush-100 text-blush-700";
}
