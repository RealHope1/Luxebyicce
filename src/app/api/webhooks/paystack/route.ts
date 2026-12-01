import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import type { Prisma } from "@prisma/client";
import { verifyPaystackSignature } from "@/lib/security";
import { env, isDbConfigured, isPaystackConfigured } from "@/lib/env";
import { completeSuccessfulPayment, failPayment } from "@/services/payment";

export async function POST(req: NextRequest) {
  const rawBody = await req.text();
  const signature = req.headers.get("x-paystack-signature") ?? "";

  if (!isPaystackConfigured || !verifyPaystackSignature(rawBody, signature, env.PAYSTACK_SECRET_KEY!)) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }

  let event: { event?: string; data?: Record<string, unknown> };
  try {
    event = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }

  if (!isDbConfigured) {
    return NextResponse.json({ error: "Database unavailable" }, { status: 503 });
  }

  const data = event.data ?? {};
  const reference = data.reference as string | undefined;
  if (!reference) return NextResponse.json({ ok: true });

  const payment = await prisma.payment.findUnique({
    where: { reference },
    include: { order: true },
  });
  if (!payment) {
    // Unknown reference — acknowledge so Paystack doesn't retry forever.
    return NextResponse.json({ ok: true });
  }

  // Idempotency: skip if we already recorded this exact provider event.
  const providerEventId = `${event.event}:${data.id ?? reference}`;
  const existingEvent = await prisma.paymentEvent.findUnique({
    where: { providerEventId },
  });
  if (existingEvent) return NextResponse.json({ ok: true });

  try {
    if (event.event === "charge.success") {
      // Independently verify with Paystack before trusting the webhook.
      const { verifyTransaction } = await import("@/lib/paystack");
      const tx = await verifyTransaction(reference);
      const expectedPesewas = Math.round(Number(payment.amount) * 100);
      if (
        tx.status === "success" &&
        tx.reference === reference &&
        tx.amount === expectedPesewas &&
        tx.currency === payment.currency
      ) {
        await completeSuccessfulPayment(payment.id, tx);
      } else {
        await failPayment(payment.id, "Verification mismatch");
      }
    } else if (
      event.event === "charge.failed" ||
      event.event === "refund.failed" ||
      event.event === "refund.pending"
    ) {
      await failPayment(payment.id, event.event);
    } else if (event.event === "refund.processed") {
      await prisma.payment.update({
        where: { id: payment.id },
        data: { status: "REFUNDED" },
      });
    }
  } catch (e) {
    console.error("Webhook processing error", e);
    return NextResponse.json({ error: "Processing failed" }, { status: 500 });
  }

  // Record the event only after successful processing — a 500 above lets
  // Paystack retry, and the payment-status guard keeps retries idempotent.
  await prisma.paymentEvent
    .create({
      data: { paymentId: payment.id, providerEventId, event: event.event ?? "unknown", payload: data as Prisma.InputJsonValue },
    })
    .catch(() => {});

  return NextResponse.json({ ok: true });
}
