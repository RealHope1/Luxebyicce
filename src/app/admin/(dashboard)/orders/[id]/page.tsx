import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireAdmin, hasRole } from "@/lib/auth";
import { formatCurrency } from "@/lib/utils";
import { updateOrderStatus, processRefund, resendOrderReceipt } from "@/app/admin/(dashboard)/orders/actions";
import { OrderReceipt } from "@/components/order-receipt";
import { getBusinessSettings } from "@/lib/business";

export const dynamic = "force-dynamic";
export const metadata = { title: "Order detail" };

const NEXT_STATUSES: Record<string, string[]> = {
  PAYMENT_CONFIRMED: ["PROCESSING", "CANCELLED"],
  PROCESSING: ["READY_FOR_DISPATCH", "CANCELLED"],
  READY_FOR_DISPATCH: ["SHIPPED", "CANCELLED"],
  SHIPPED: ["OUT_FOR_DELIVERY"],
  OUT_FOR_DELIVERY: ["DELIVERED"],
};

export default async function AdminOrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const profile = await requireAdmin();
  const { id } = await params;
  const order = await prisma.order.findUnique({
    where: { id },
    include: {
      items: true,
      payments: { orderBy: { createdAt: "desc" } },
      statusHistory: { orderBy: { createdAt: "asc" } },
      profile: { select: { phone: true, email: true } },
    },
  });
  if (!order) notFound();

  const canRefund = hasRole(profile, ["SUPER_ADMIN", "STORE_ADMIN"]);
  const nextStatuses = NEXT_STATUSES[order.status] ?? [];
  const paidPayment = order.payments.find((p) => p.status === "SUCCESS");
  const settings = await getBusinessSettings();

  return (
    <div>
      <Link href="/admin/orders" className="text-[12px] font-bold text-blush-700 hover:underline">← All orders</Link>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-ink">{order.orderNumber}</h1>
          <p className="text-[12px] text-muted">{order.createdAt.toLocaleString("en-GH")} · {order.customerName} · {order.phone}</p>
          {paidPayment && (
            <p className="mt-1 text-[12px]">
              <span className="text-[10px] font-extrabold tracking-[0.18em] uppercase text-blush-600">Tracking no. </span>
              <span className="font-mono font-bold text-ink">{paidPayment.reference}</span>
            </p>
          )}
        </div>
        <span className="text-[11px] font-bold px-3 py-1.5 rounded-full bg-blush-100 text-blush-700 uppercase">{order.status.toLowerCase().replace(/_/g, " ")}</span>
      </div>

      {nextStatuses.length > 0 && (
        <form action={async (fd) => { "use server"; await updateOrderStatus(order.id, fd); }} className="mt-5 bg-white rounded-2xl border border-blush-100 p-5 flex flex-wrap items-center gap-3">
          <span className="text-[12px] font-bold text-muted uppercase tracking-wide">Update status</span>
          <select name="status" className="rounded-full border border-blush-200 px-4 py-2 text-[13px] font-semibold">
            {nextStatuses.map((s) => <option key={s} value={s}>{s.toLowerCase().replace(/_/g, " ")}</option>)}
          </select>
          <input name="note" placeholder="Note (optional)" className="rounded-full border border-blush-200 px-4 py-2 text-[13px] flex-1 min-w-40" />
          <button className="bg-blush-700 hover:bg-blush-800 text-white text-[12px] font-bold px-5 py-2 rounded-full transition">Update</button>
        </form>
      )}

      <div className="mt-6 grid lg:grid-cols-2 gap-6">
        <section className="bg-white rounded-2xl border border-blush-100 p-6">
          <h2 className="font-extrabold text-ink mb-4">Items</h2>
          {order.items.map((item) => (
            <div key={item.id} className="flex justify-between text-[13px] py-1.5">
              <span className="text-[#5c4350]">{item.name} × {item.quantity}</span>
              <span className="font-bold">{formatCurrency(Number(item.lineTotal), order.currency)}</span>
            </div>
          ))}
          <div className="mt-4 border-t border-blush-100 pt-4 space-y-1.5 text-[13px]">
            <div className="flex justify-between"><span className="text-muted">Subtotal</span><span className="font-bold">{formatCurrency(Number(order.subtotal), order.currency)}</span></div>
            <div className="flex justify-between"><span className="text-muted">Delivery</span><span className="font-bold">{formatCurrency(Number(order.deliveryFee), order.currency)}</span></div>
            {Number(order.discountTotal) > 0 && <div className="flex justify-between"><span className="text-muted">Discount</span><span className="font-bold">-{formatCurrency(Number(order.discountTotal), order.currency)}</span></div>}
            <div className="flex justify-between text-base"><span className="font-extrabold text-ink">Total</span><span className="font-extrabold text-blush-700">{formatCurrency(Number(order.total), order.currency)}</span></div>
          </div>
        </section>

        <div className="space-y-6">
          <section className="bg-white rounded-2xl border border-blush-100 p-6">
            <h2 className="font-extrabold text-ink mb-3">Customer & delivery</h2>
            <p className="text-[13px] text-[#5c4350]">{order.customerName} · {order.phone}{order.email ? ` · ${order.email}` : ""}</p>
            <p className="text-[13px] text-[#5c4350] mt-2">{order.address}</p>
            <p className="text-[13px] text-[#5c4350]">{order.city}, {order.region}</p>
            {order.instructions && <p className="text-[12px] text-muted mt-2">Instructions: {order.instructions}</p>}
          </section>

          <section className="bg-white rounded-2xl border border-blush-100 p-6">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-extrabold text-ink">Payments</h2>
              {paidPayment && (
                <form action={async () => { "use server"; await resendOrderReceipt(order.id); }}>
                  <button className="text-[12px] font-bold text-blush-700 bg-blush-50 px-4 py-2 rounded-full hover:bg-blush-100 transition">
                    Send receipt to customer
                  </button>
                </form>
              )}
            </div>
            {order.payments.map((p) => (
              <div key={p.id} className="text-[13px] space-y-1 py-2 border-b border-blush-50 last:border-0">
                <div className="flex justify-between"><span className="text-muted">Ref</span><span className="font-mono font-bold">{p.reference}</span></div>
                <div className="flex justify-between"><span className="text-muted">Amount</span><span className="font-bold">{formatCurrency(Number(p.amount), p.currency)}</span></div>
                <div className="flex justify-between"><span className="text-muted">Status</span><span className="font-bold uppercase">{p.status}</span></div>
                {p.channel && <div className="flex justify-between"><span className="text-muted">Channel</span><span className="font-bold">{p.channel}</span></div>}
              </div>
            ))}
            {canRefund && paidPayment && order.status !== "REFUNDED" && (
              <form action={async (fd) => { "use server"; await processRefund(order.id); }} className="mt-3">
                <button className="text-[12px] font-bold text-red-600 bg-red-50 px-4 py-2 rounded-full hover:bg-red-100 transition">
                  Process refund via Paystack
                </button>
              </form>
            )}
          </section>

          <section className="bg-white rounded-2xl border border-blush-100 p-6">
            <h2 className="font-extrabold text-ink mb-3">History</h2>
            <ol className="space-y-2">
              {order.statusHistory.map((h) => (
                <li key={h.id} className="text-[12.5px]">
                  <span className="font-bold text-ink">{h.toStatus.toLowerCase().replace(/_/g, " ")}</span>
                  <span className="text-muted"> · {h.createdAt.toLocaleString("en-GH")}</span>
                </li>
              ))}
            </ol>
          </section>
        </div>
      </div>

      <section className="mt-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
          <h2 className="font-extrabold text-ink">Customer receipt</h2>
          {paidPayment && (
            <form action={async () => { "use server"; await resendOrderReceipt(order.id); }}>
              <button className="text-[12px] font-bold text-white bg-blush-700 px-5 py-2 rounded-full hover:bg-blush-800 transition">
                Send receipt to customer via WhatsApp
              </button>
            </form>
          )}
        </div>
        <div className="max-w-xl">
          <OrderReceipt order={order} storeName={settings.storeName} />
        </div>
      </section>
    </div>
  );
}
