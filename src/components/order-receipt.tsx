import { formatCurrency } from "@/lib/utils";
import { formatReceiptDate, type ReceiptOrder } from "@/lib/receipt";

export function OrderReceipt({ order, storeName = "Luxebyicce" }: { order: ReceiptOrder; storeName?: string }) {
  const paid = order.payments.find((p) => p.status === "SUCCESS") ?? order.payments[0];
  const received = order.payments
    .filter((p) => p.status === "SUCCESS")
    .reduce((sum, p) => sum + Number(p.amount), 0);
  const balance = Math.max(0, Number(order.total) - received);

  return (
    <div className="bg-white rounded-2xl border border-blush-100 overflow-hidden">
      <div className="bg-ink text-white px-6 py-5">
        <p className="text-[10px] font-extrabold tracking-[0.3em] uppercase text-blush-300">{storeName}</p>
        <h2 className="mt-1 text-lg font-extrabold">Order Receipt</h2>
        <p className="mt-0.5 text-[12px] text-white/60 font-mono">
          {order.orderNumber} · {formatReceiptDate(order.createdAt)}
        </p>
      </div>

      <div className="px-6 py-5">
        <div className="rounded-xl bg-blush-50 border border-blush-100 px-4 py-3 text-[12.5px] space-y-1">
          <p className="text-[10px] font-extrabold tracking-[0.2em] uppercase text-blush-600">Customer details</p>
          <p className="font-bold text-ink">{order.customerName}</p>
          <p className="text-[#5c4350]">{order.phone}{order.email ? ` · ${order.email}` : ""}</p>
          <p className="text-[#5c4350]">{order.address}, {order.city}, {order.region}</p>
          {order.instructions && <p className="text-muted">Instructions: {order.instructions}</p>}
        </div>

        <div className="mt-4 border-t border-dashed border-blush-200 pt-3">
          {order.items.map((item) => (
            <div key={item.id} className="flex justify-between gap-3 text-[13px] py-1">
              <span className="text-[#5c4350] min-w-0">
                {item.name}
                <span className="block text-[11px] text-muted">{item.quantity} × {formatCurrency(Number(item.unitPrice), order.currency)}</span>
              </span>
              <span className="font-bold whitespace-nowrap">{formatCurrency(Number(item.lineTotal), order.currency)}</span>
            </div>
          ))}
        </div>

        <div className="mt-3 border-t border-dashed border-blush-200 pt-3 space-y-1.5 text-[13px]">
          <div className="flex justify-between"><span className="text-muted">Subtotal</span><span className="font-bold">{formatCurrency(Number(order.subtotal), order.currency)}</span></div>
          <div className="flex justify-between"><span className="text-muted">Delivery</span><span className="font-bold">{formatCurrency(Number(order.deliveryFee), order.currency)}</span></div>
          {Number(order.discountTotal) > 0 && (
            <div className="flex justify-between"><span className="text-muted">Discount{order.couponCode ? ` (${order.couponCode})` : ""}</span><span className="font-bold">-{formatCurrency(Number(order.discountTotal), order.currency)}</span></div>
          )}
          <div className="flex justify-between pt-1.5 border-t border-blush-100 text-base">
            <span className="font-extrabold text-ink">Total</span>
            <span className="font-extrabold text-blush-700">{formatCurrency(Number(order.total), order.currency)}</span>
          </div>
        </div>

        <div className="mt-4 rounded-xl bg-blush-50 border border-blush-100 px-4 py-3">
          <p className="text-[10px] font-extrabold tracking-[0.2em] uppercase text-blush-600 mb-2">Payment summary</p>
          {paid ? (
            <div className="space-y-1 text-[12.5px]">
              <div className="flex justify-between"><span className="text-muted">Total paid</span><span className="font-bold text-ink">{formatCurrency(received || Number(paid.amount), paid.currency)}</span></div>
              {balance > 0 && <div className="flex justify-between"><span className="text-muted">Balance due</span><span className="font-bold text-red-600">{formatCurrency(balance, order.currency)}</span></div>}
              {paid.channel && <div className="flex justify-between"><span className="text-muted">Channel</span><span className="font-bold capitalize">{paid.channel.toLowerCase().replace(/_/g, " ")}</span></div>}
              {paid.paidAt && <div className="flex justify-between"><span className="text-muted">Paid at</span><span className="font-bold">{formatReceiptDate(paid.paidAt)}</span></div>}
              <div className="flex justify-between"><span className="text-muted">Reference</span><span className="font-mono font-bold text-[11px] truncate max-w-[55%]">{paid.reference}</span></div>
              <div className="flex justify-between"><span className="text-muted">Status</span><span className="font-bold uppercase text-[11px]">{paid.status}</span></div>
            </div>
          ) : (
            <p className="text-[12.5px] text-muted">No payment recorded yet — amount due {formatCurrency(Number(order.total), order.currency)}.</p>
          )}
        </div>
      </div>
    </div>
  );
}
