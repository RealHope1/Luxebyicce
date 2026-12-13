import { prisma } from "@/lib/prisma";
import { OrderStatus, PaymentStatus, Prisma } from "@prisma/client";
import { sendOrderReceiptWhatsApp } from "@/lib/whatsapp";
import { buildReceiptText, type ReceiptOrder } from "@/lib/receipt";
import { getBusinessSettings } from "@/lib/business";
import type { PaystackVerifyResponse } from "@/lib/paystack";

export async function completeSuccessfulPayment(paymentId: string, tx: NonNullable<PaystackVerifyResponse["data"]>) {
  const result = await prisma.$transaction(async (db) => {
    const payment = await db.payment.findUnique({
      where: { id: paymentId },
      include: { order: { include: { items: true, payments: true } } },
    });
    if (!payment) throw new Error("Payment not found");

    // Atomic claim: only the first concurrent caller flips the status, so
    // stock is never decremented twice for the same payment.
    const claimed = await db.payment.updateMany({
      where: { id: payment.id, status: { notIn: ["SUCCESS", "REFUNDED"] } },
      data: {
        status: "SUCCESS",
        paidAt: tx.paid_at ? new Date(tx.paid_at) : new Date(),
        channel: mapChannel(tx.channel),
      },
    });
    if (claimed.count === 0) return { alreadyProcessed: true as const };

    // Only transition the order if it is still awaiting payment.
    if (payment.order.status === "PENDING_PAYMENT") {
      await db.order.update({
        where: { id: payment.orderId },
        data: { status: "PAYMENT_CONFIRMED", paidAt: new Date() },
      });
      await db.orderStatusHistory.create({
        data: {
          orderId: payment.orderId,
          fromStatus: "PENDING_PAYMENT",
          toStatus: "PAYMENT_CONFIRMED",
          note: `Payment confirmed via ${tx.channel}`,
          changedBy: "system",
        },
      });
    }

    // Decrement stock safely.
    for (const item of payment.order.items) {
      if (item.productId) {
        await db.product.update({
          where: { id: item.productId },
          data: {
            stockQuantity: { decrement: item.quantity },
            soldCount: { increment: item.quantity },
          },
        });
      }
      if (item.variantId) {
        await db.productVariant.update({
          where: { id: item.variantId },
          data: { stock: { decrement: item.quantity } },
        });
      }
    }

    return { alreadyProcessed: false as const, order: payment.order };
  });

  if (!result.alreadyProcessed && result.order) {
    const settings = await getBusinessSettings();
    const receiptOrder = result.order as ReceiptOrder;
    // Refresh payments so the receipt reflects the just-confirmed payment.
    const fresh = await prisma.order.findUnique({
      where: { id: receiptOrder.id },
      include: { items: true, payments: true },
    });
    const receipt = fresh ?? receiptOrder;
    await sendOrderReceiptWhatsApp(receipt.phone, buildReceiptText(receipt, settings.storeName)).catch(() => {});
    await prisma.notification.create({
      data: {
        profileId: result.order.profileId,
        orderId: result.order.id,
        type: "ORDER_CONFIRMED",
        title: "Order confirmed",
        body: `Your order ${result.order.orderNumber} has been confirmed.`,
      },
    }).catch(() => {});
  }
}

export async function failPayment(paymentId: string, reason: string) {
  await prisma.$transaction(async (db) => {
    const payment = await db.payment.findUnique({
      where: { id: paymentId },
      include: { order: true },
    });
    if (!payment || payment.status === "SUCCESS" || payment.status === "REFUNDED") return;
    await db.payment.update({
      where: { id: payment.id },
      data: { status: "FAILED" satisfies PaymentStatus },
    });
    if (payment.order.status === "PENDING_PAYMENT") {
      await db.order.update({
        where: { id: payment.orderId },
        data: { status: "CANCELLED" satisfies OrderStatus },
      });
      await db.orderStatusHistory.create({
        data: {
          orderId: payment.orderId,
          fromStatus: "PENDING_PAYMENT",
          toStatus: "CANCELLED",
          note: `Payment failed: ${reason}`,
          changedBy: "system",
        },
      });
    }
  });
}

function mapChannel(channel: string): "MOBILE_MONEY" | "CARD" | "BANK_TRANSFER" | "OTHER" {
  if (["mobile_money", "ussd", "bank"].includes(channel)) return channel === "bank" ? "BANK_TRANSFER" : "MOBILE_MONEY";
  if (channel === "card") return "CARD";
  return "OTHER";
}
