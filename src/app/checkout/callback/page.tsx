import Link from "next/link";
import { CheckCircle2, XCircle, Clock, ArrowRight, Hash } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { formatCurrency } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata = { title: "Order status" };

export default async function CheckoutCallbackPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const sp = await searchParams;
  const status = sp.status ?? "pending";
  const reference = sp.reference ?? sp.order;

  let order = null;
  if (reference) {
    order = await prisma.order.findFirst({
      where: { OR: [{ orderNumber: reference }, { payments: { some: { reference } } }] },
      include: { items: true, payments: true },
      orderBy: { createdAt: "desc" },
    }).catch(() => null);
  }

  const Icon = status === "success" ? CheckCircle2 : status === "failed" || status === "invalid" || status === "not-found" ? XCircle : Clock;
  const iconColor = status === "success" ? "text-green-500" : status === "failed" ? "text-red-500" : "text-amber-500";
  const title =
    status === "success" ? "Payment successful!" :
    status === "failed" ? "Payment failed" :
    status === "pending" ? "Order received" :
    status === "invalid" || status === "not-found" ? "We couldn't find that order" :
    "Confirming your payment";

  return (
    <div className="max-w-lg mx-auto px-4 py-20 text-center">
      <Icon className={`w-16 h-16 mx-auto ${iconColor}`} />
      <h1 className="mt-5 text-2xl font-extrabold text-ink">{title}</h1>
      {order && (
        <div className="mt-6 bg-white rounded-2xl border border-blush-100 p-6 text-left">
          <div className="flex justify-between text-[13px]"><span className="text-muted">Order</span><span className="font-bold">{order.orderNumber}</span></div>
          <div className="flex justify-between text-[13px] mt-2"><span className="text-muted">Status</span><span className="font-bold capitalize">{order.status.toLowerCase().replace(/_/g, " ")}</span></div>
          <div className="flex justify-between text-[13px] mt-2"><span className="text-muted">Total</span><span className="font-bold text-blush-700">{formatCurrency(Number(order.total), order.currency)}</span></div>
          {(() => {
            const paid = order.payments.find((p) => p.status === "SUCCESS");
            return paid ? (
              <div className="mt-4 rounded-xl bg-ink text-white px-4 py-3 text-left">
                <p className="text-[9px] font-extrabold tracking-[0.2em] uppercase text-blush-300 flex items-center gap-1"><Hash className="w-3 h-3" /> Tracking number</p>
                <p className="font-mono font-bold text-[13px] mt-0.5">{paid.reference}</p>
              </div>
            ) : null;
          })()}
          <p className="mt-4 text-[12px] text-muted leading-relaxed">
            We&apos;ll send order updates on WhatsApp{order.phone ? ` to ${order.phone}` : ""}. Save your order number to track delivery.
          </p>
        </div>
      )}
      <div className="mt-8 flex justify-center gap-3">
        <Link href="/products" className="inline-flex items-center gap-2 bg-blush-700 text-white font-bold text-sm px-6 py-3 rounded-full hover:bg-blush-800 transition">
          Continue shopping <ArrowRight className="w-4 h-4" />
        </Link>
        <Link href="/track-order" className="inline-flex items-center gap-2 bg-white border border-blush-200 text-ink font-bold text-sm px-6 py-3 rounded-full hover:border-blush-400 transition">
          Track order
        </Link>
      </div>
    </div>
  );
}
