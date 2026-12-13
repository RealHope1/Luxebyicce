import type { Order, OrderItem, Payment } from "@prisma/client";
import { formatCurrency } from "@/lib/utils";

export type ReceiptOrder = Order & { items: OrderItem[]; payments: Payment[] };

const dateFmt = new Intl.DateTimeFormat("en-GH", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Africa/Accra",
});

export function formatReceiptDate(d: Date): string {
  return dateFmt.format(d);
}

/** Plain-text receipt for WhatsApp (uses *bold* WhatsApp formatting). */
export function buildReceiptText(order: ReceiptOrder, storeName = "Luxebyicce"): string {
  const money = (n: unknown) => formatCurrency(Number(n), order.currency);
  const paid = order.payments.find((p) => p.status === "SUCCESS") ?? order.payments[0];

  const lines = [
    `*${storeName} — ORDER RECEIPT*`,
    ``,
    `Order: *${order.orderNumber}*`,
    `Date: ${formatReceiptDate(order.createdAt)}`,
    `Customer: ${order.customerName}`,
    ``,
    `*ORDER SUMMARY*`,
    ...order.items.map((i) => `• ${i.name} × ${i.quantity} — ${money(i.lineTotal)}`),
    `--------------------`,
    `Subtotal: ${money(order.subtotal)}`,
    `Delivery: ${money(order.deliveryFee)}`,
  ];
  if (Number(order.discountTotal) > 0) {
    lines.push(`Discount: -${money(order.discountTotal)}`);
  }
  lines.push(
    `*TOTAL: ${money(order.total)}*`,
    ``,
    `*PAYMENT SUMMARY*`,
    paid
      ? `Amount paid: *${money(paid.amount)}*`
      : `Amount due: ${money(order.total)}`,
  );
  if (paid?.channel) lines.push(`Channel: ${paid.channel.toLowerCase().replace(/_/g, " ")}`);
  if (paid?.reference) lines.push(`Ref: ${paid.reference}`);
  if (paid?.paidAt) lines.push(`Paid at: ${formatReceiptDate(paid.paidAt)}`);
  lines.push(`Payment status: ${paid?.status ?? order.status}`);
  lines.push(``, `Thank you for shopping with ${storeName}!`);
  return lines.join("\n");
}
