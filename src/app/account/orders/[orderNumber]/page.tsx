import { notFound } from "next/navigation";
import { Hash } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireCustomer } from "@/lib/auth";
import { formatCurrency } from "@/lib/utils";
import { OrderReceipt } from "@/components/order-receipt";
import { getBusinessSettings } from "@/lib/business";

export const dynamic = "force-dynamic";
export const metadata = { title: "Order details" };

export default async function OrderDetailPage({ params }: { params: Promise<{ orderNumber: string }> }) {
  const profile = await requireCustomer();
  const { orderNumber } = await params;
  const order = await prisma.order.findUnique({
    where: { orderNumber: orderNumber.toUpperCase() },
    include: {
      items: true,
      payments: true,
      statusHistory: { orderBy: { createdAt: "asc" } },
    },
  });
  if (!order || order.profileId !== profile.id) notFound();
  const settings = await getBusinessSettings();

  return (
    <div>
      <h1 className="text-2xl font-extrabold text-ink">{order.orderNumber}</h1>
      <p className="text-[13px] text-muted mt-1">Placed {order.createdAt.toLocaleString("en-GH")}</p>

      {(() => {
        const paid = order.payments.find((p) => p.status === "SUCCESS");
        return paid ? (
          <div className="mt-4 inline-flex items-center gap-3 rounded-xl bg-ink text-white px-4 py-3">
            <Hash className="w-4 h-4 text-blush-300 shrink-0" />
            <div>
              <p className="text-[9px] font-extrabold tracking-[0.2em] uppercase text-blush-300">Tracking number</p>
              <p className="font-mono font-bold text-[13px]">{paid.reference}</p>
            </div>
          </div>
        ) : (
          <p className="mt-4 text-[12px] text-muted bg-blush-50 rounded-xl px-4 py-3 max-w-md">
            Your tracking number is generated once payment is confirmed.
          </p>
        );
      })()}

      <div className="mt-6 grid lg:grid-cols-2 gap-6">
        <section className="bg-white rounded-2xl border border-blush-100 p-6">
          <h2 className="font-extrabold text-ink mb-4">Items</h2>
          <div className="space-y-3">
            {order.items.map((item) => (
              <div key={item.id} className="flex justify-between text-[13px]">
                <span className="text-[#5c4350]">{item.name} × {item.quantity}</span>
                <span className="font-bold">{formatCurrency(Number(item.lineTotal), order.currency)}</span>
              </div>
            ))}
          </div>
          <div className="mt-4 space-y-1.5 text-[13px] border-t border-blush-100 pt-4">
            <Row label="Subtotal" value={formatCurrency(Number(order.subtotal), order.currency)} />
            <Row label="Delivery" value={formatCurrency(Number(order.deliveryFee), order.currency)} />
            {Number(order.discountTotal) > 0 && <Row label={`Discount (${order.couponCode ?? ""})`} value={`-${formatCurrency(Number(order.discountTotal), order.currency)}`} />}
            <Row label="Total" value={formatCurrency(Number(order.total), order.currency)} bold />
          </div>
        </section>

        <div className="space-y-6">
          <section className="bg-white rounded-2xl border border-blush-100 p-6">
            <h2 className="font-extrabold text-ink mb-3">Delivery</h2>
            <p className="text-[13px] text-[#5c4350]">{order.address}</p>
            <p className="text-[13px] text-[#5c4350]">{order.city}, {order.region}</p>
            {order.instructions && <p className="text-[12px] text-muted mt-2">Note: {order.instructions}</p>}
          </section>
          <section className="bg-white rounded-2xl border border-blush-100 p-6">
            <h2 className="font-extrabold text-ink mb-3">Payment</h2>
            {order.payments.map((p) => (
              <div key={p.id} className="text-[13px] space-y-1">
                <Row label="Reference" value={p.reference} />
                <Row label="Amount" value={formatCurrency(Number(p.amount), p.currency)} />
                <Row label="Status" value={p.status.toLowerCase()} />
                {p.channel && <Row label="Channel" value={p.channel.toLowerCase().replace(/_/g, " ")} />}
              </div>
            ))}
          </section>
          <section className="bg-white rounded-2xl border border-blush-100 p-6">
            <h2 className="font-extrabold text-ink mb-3">Status history</h2>
            <ol className="space-y-2.5">
              {order.statusHistory.map((h) => (
                <li key={h.id} className="flex gap-3 text-[12.5px]">
                  <span className="w-2 h-2 rounded-full bg-blush-500 mt-1.5 shrink-0" />
                  <div>
                    <span className="font-bold text-ink">{h.toStatus.toLowerCase().replace(/_/g, " ")}</span>
                    <span className="text-muted"> · {h.createdAt.toLocaleString("en-GH")}</span>
                    {h.note && <p className="text-muted">{h.note}</p>}
                  </div>
                </li>
              ))}
            </ol>
          </section>
        </div>
      </div>

      <section className="mt-6">
        <h2 className="font-extrabold text-ink mb-3">Receipt</h2>
        <div className="max-w-xl">
          <OrderReceipt order={order} storeName={settings.storeName} />
        </div>
      </section>
    </div>
  );
}

function Row({ label, value, bold }: { label: string; value: string; bold?: boolean }) {
  return (
    <div className={`flex justify-between ${bold ? "font-extrabold text-ink" : "text-[#5c4350]"}`}>
      <span>{label}</span><span className="font-bold">{value}</span>
    </div>
  );
}
