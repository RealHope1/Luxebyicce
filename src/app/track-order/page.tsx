import { prisma } from "@/lib/prisma";
import { normalizePhone } from "@/lib/security";
import { formatCurrency } from "@/lib/utils";
import { Package, CheckCircle2, Hash } from "lucide-react";

export const dynamic = "force-dynamic";
export const metadata = { title: "Track your order" };

const STATUS_STEPS = [
  "PENDING_PAYMENT",
  "PAYMENT_CONFIRMED",
  "PROCESSING",
  "READY_FOR_DISPATCH",
  "SHIPPED",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
] as const;

export default async function TrackOrderPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const sp = await searchParams;
  const orderNumber = sp.order?.trim().toUpperCase();
  const phone = sp.phone?.trim();

  let order = null;
  let error = "";
  if (orderNumber && phone) {
    order = await prisma.order.findUnique({
      where: { orderNumber },
      include: {
        items: true,
        payments: { where: { status: "SUCCESS" }, take: 1 },
        statusHistory: { orderBy: { createdAt: "asc" } },
      },
    }).catch(() => null);
    if (!order || order.phone !== normalizePhone(phone)) {
      order = null;
      error = "We couldn't find an order matching that number and phone. Check both and try again.";
    }
  } else if (orderNumber || phone) {
    error = "Enter both your order number and the phone number used at checkout.";
  }

  const stepIndex = order ? STATUS_STEPS.indexOf(order.status as (typeof STATUS_STEPS)[number]) : -1;

  return (
    <div className="max-w-xl mx-auto px-4 py-14">
      <div className="text-center">
        <Package className="w-12 h-12 mx-auto text-blush-500" />
        <h1 className="mt-4 text-3xl font-extrabold text-ink">Track your order</h1>
        <p className="text-[13px] text-muted mt-2">Enter your order number and the phone number used at checkout.</p>
      </div>

      <form method="get" className="mt-8 bg-white rounded-2xl border border-blush-100 p-6 space-y-4">
        <div>
          <label className="block text-[11px] font-bold tracking-wide text-muted uppercase mb-1.5">Order number</label>
          <input name="order" required defaultValue={orderNumber ?? ""} placeholder="e.g. LB-XXXX-XXXX" className="w-full rounded-xl border border-blush-200 bg-blush-50 px-4 py-3 text-sm uppercase outline-none focus:border-blush-400" />
        </div>
        <div>
          <label className="block text-[11px] font-bold tracking-wide text-muted uppercase mb-1.5">Phone number</label>
          <input name="phone" required type="tel" defaultValue={phone ?? ""} placeholder="024 123 4567" className="w-full rounded-xl border border-blush-200 bg-blush-50 px-4 py-3 text-sm outline-none focus:border-blush-400" />
        </div>
        {error && <p className="text-[13px] text-red-600 font-semibold">{error}</p>}
        <button className="w-full bg-blush-700 hover:bg-blush-800 text-white font-bold text-sm py-3.5 rounded-full transition">Track order</button>
      </form>

      {order && (
        <div className="mt-8 bg-white rounded-2xl border border-blush-100 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[10px] font-bold tracking-[0.18em] text-blush-600 uppercase">Order</p>
              <p className="font-extrabold text-ink">{order.orderNumber}</p>
            </div>
            <span className={`text-[11px] font-bold px-3 py-1.5 rounded-full ${order.status === "DELIVERED" ? "bg-green-100 text-green-700" : order.status === "CANCELLED" || order.status === "REFUNDED" ? "bg-red-100 text-red-600" : "bg-blush-100 text-blush-700"}`}>
              {order.status.toLowerCase().replace(/_/g, " ")}
            </span>
          </div>

          {/* Tracking number — only revealed after payment is confirmed */}
          {order.payments[0] ? (
            <div className="mt-4 flex items-center gap-3 rounded-xl bg-ink text-white px-4 py-3">
              <Hash className="w-4 h-4 text-blush-300 shrink-0" />
              <div className="min-w-0">
                <p className="text-[9px] font-extrabold tracking-[0.2em] uppercase text-blush-300">Tracking number</p>
                <p className="font-mono font-bold text-[13px] truncate">{order.payments[0].reference}</p>
              </div>
            </div>
          ) : (
            <p className="mt-4 text-[12px] text-muted bg-blush-50 rounded-xl px-4 py-3">
              🔒 Your tracking number is generated once payment is confirmed — complete payment to unlock it.
            </p>
          )}

          {/* Progress */}
          {stepIndex >= 0 && (
            <div className="mt-6">
              <div className="flex justify-between">
                {STATUS_STEPS.map((s, i) => (
                  <div key={s} className="flex flex-col items-center gap-1.5 flex-1">
                    <div className={`w-3 h-3 rounded-full ${i <= stepIndex ? "bg-blush-600" : "bg-blush-100"}`} />
                    <span className={`text-[8px] font-bold text-center leading-tight ${i <= stepIndex ? "text-ink" : "text-muted"}`}>
                      {s.toLowerCase().replace(/_/g, " ")}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
          {(order.status === "CANCELLED" || order.status === "REFUNDED") && (
            <p className="mt-5 text-[13px] text-red-600 font-semibold">This order was {order.status.toLowerCase()}. Contact us on WhatsApp if you need help.</p>
          )}

          <div className="mt-6 border-t border-blush-100 pt-4 space-y-2">
            {order.items.map((item) => (
              <div key={item.id} className="flex justify-between text-[13px]">
                <span className="text-[#5c4350]">{item.name} × {item.quantity}</span>
                <span className="font-bold">{formatCurrency(Number(item.lineTotal), order.currency)}</span>
              </div>
            ))}
            <div className="flex justify-between text-[13px] pt-2 border-t border-blush-100">
              <span className="text-muted">Total</span>
              <span className="font-extrabold text-blush-700">{formatCurrency(Number(order.total), order.currency)}</span>
            </div>
          </div>

          <div className="mt-5 flex items-center gap-2 text-[12px] text-muted">
            <CheckCircle2 className="w-4 h-4 text-blush-500" />
            Delivery to {order.city}, {order.region}
          </div>
        </div>
      )}
    </div>
  );
}
