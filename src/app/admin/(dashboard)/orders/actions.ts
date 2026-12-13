"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireAdmin, logAudit, hasRole } from "@/lib/auth";
import { OrderStatus } from "@prisma/client";
import { sendOrderStatusWhatsApp, sendOrderReceiptWhatsApp } from "@/lib/whatsapp";
import { refundTransaction } from "@/lib/paystack";
import { buildReceiptText } from "@/lib/receipt";
import { getBusinessSettings } from "@/lib/business";

const ALLOWED_TRANSITIONS: Record<string, OrderStatus[]> = {
  PENDING_PAYMENT: ["CANCELLED"],
  PAYMENT_CONFIRMED: ["PROCESSING", "CANCELLED"],
  PROCESSING: ["READY_FOR_DISPATCH", "CANCELLED"],
  READY_FOR_DISPATCH: ["SHIPPED", "CANCELLED"],
  SHIPPED: ["OUT_FOR_DELIVERY"],
  OUT_FOR_DELIVERY: ["DELIVERED"],
  DELIVERED: [],
  CANCELLED: [],
  REFUNDED: [],
};

export async function updateOrderStatus(orderId: string, formData: FormData) {
  const profile = await requireAdmin();
  const status = formData.get("status") as OrderStatus;
  const note = (formData.get("note") as string) || null;

  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order) return { error: "Order not found" };

  const allowed = ALLOWED_TRANSITIONS[order.status] ?? [];
  if (!allowed.includes(status)) {
    return { error: `Cannot move from ${order.status} to ${status}` };
  }

  await prisma.$transaction(async (tx) => {
    await tx.order.update({ where: { id: orderId }, data: { status } });
    await tx.orderStatusHistory.create({
      data: { orderId, fromStatus: order.status, toStatus: status, note, changedBy: profile.id },
    });
  });

  await logAudit(profile.id, profile.roles[0]?.role, "ORDER_STATUS_UPDATE", "order", orderId, { from: order.status, to: status });
  await sendOrderStatusWhatsApp(order.phone, order.orderNumber, status.toLowerCase().replace(/_/g, " ")).catch(() => {});

  revalidatePath(`/admin/orders/${orderId}`);
  revalidatePath("/admin/orders");
  return { ok: true };
}

export async function resendOrderReceipt(orderId: string) {
  const profile = await requireAdmin();
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { items: true, payments: true },
  });
  if (!order) return { error: "Order not found" };
  if (!order.payments.some((p) => p.status === "SUCCESS")) {
    return { error: "No successful payment — receipt only sends after payment is received" };
  }

  const settings = await getBusinessSettings();
  const result = await sendOrderReceiptWhatsApp(order.phone, buildReceiptText(order, settings.storeName));
  if (!result.ok) return { error: result.error ?? "Failed to send receipt" };

  await logAudit(profile.id, profile.roles[0]?.role, "ORDER_RECEIPT_SENT", "order", orderId, {});
  return { ok: true };
}

export async function processRefund(orderId: string) {
  const profile = await requireAdmin();
  if (!hasRole(profile, ["SUPER_ADMIN", "STORE_ADMIN"])) return { error: "Insufficient permissions" };

  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { payments: true },
  });
  if (!order) return { error: "Order not found" };
  const payment = order.payments.find((p) => p.status === "SUCCESS");
  if (!payment) return { error: "No successful payment to refund" };

  try {
    await refundTransaction({ transactionReference: payment.reference });
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Refund failed" };
  }

  await prisma.$transaction(async (tx) => {
    await tx.payment.update({ where: { id: payment.id }, data: { status: "REFUNDED" } });
    await tx.order.update({ where: { id: orderId }, data: { status: "REFUNDED" } });
    await tx.orderStatusHistory.create({
      data: { orderId, fromStatus: order.status, toStatus: "REFUNDED", note: "Refund processed via Paystack", changedBy: profile.id },
    });
  });
  await logAudit(profile.id, profile.roles[0]?.role, "ORDER_REFUND", "order", orderId, { payment: payment.reference });

  revalidatePath(`/admin/orders/${orderId}`);
  return { ok: true };
}
