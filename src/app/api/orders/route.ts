import { NextRequest, NextResponse } from "next/server";
import { createOrderFromCheckout, OrderError } from "@/services/order";
import { initializeTransaction } from "@/lib/paystack";
import { env, isPaystackConfigured } from "@/lib/env";
import { prisma } from "@/lib/prisma";
import { getCurrentProfile } from "@/lib/auth";
import { rateLimit } from "@/lib/rate-limit";

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  const rl = rateLimit(`order:${ip}`, 10, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many requests. Try again shortly." }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const profile = await getCurrentProfile();

  let order;
  try {
    order = await createOrderFromCheckout(body, profile?.id ?? null);
  } catch (e) {
    if (e instanceof OrderError) {
      return NextResponse.json({ error: e.message }, { status: e.status });
    }
    console.error("Order creation failed", e);
    return NextResponse.json({ error: "Could not create order. Please try again." }, { status: 500 });
  }

  // Find or reuse the pending payment for this order.
  let payment = await prisma.payment.findFirst({
    where: { orderId: order.orderId, status: { in: ["PENDING", "PROCESSING"] } },
  });

  if (!payment) {
    const reference = `${order.orderNumber}-${Date.now().toString(36).toUpperCase()}`;
    payment = await prisma.payment.create({
      data: {
        orderId: order.orderId,
        reference,
        amount: order.total,
        currency: order.currency,
        status: "PENDING",
      },
    });
  }

  if (!isPaystackConfigured) {
    return NextResponse.json({
      error: "Payments are not configured yet. Please contact us on WhatsApp to complete your order.",
      orderNumber: order.orderNumber,
      whatsapp: true,
    }, { status: 503 });
  }

  try {
    const init = await initializeTransaction({
      email: (body as { email?: string })?.email || `${order.orderNumber}@luxebyicce.com`,
      amountPesewas: Math.round(order.total * 100),
      reference: payment.reference,
      callbackUrl: `${env.NEXT_PUBLIC_SITE_URL}/checkout/callback?reference=${payment.reference}`,
      metadata: { orderId: order.orderId, orderNumber: order.orderNumber },
    });

    await prisma.payment.update({
      where: { id: payment.id },
      data: { status: "PROCESSING", metadata: { accessCode: init.access_code } },
    });

    return NextResponse.json({
      authorizationUrl: init.authorization_url,
      accessCode: init.access_code,
      reference: payment.reference,
      orderNumber: order.orderNumber,
      total: order.total,
      currency: order.currency,
    });
  } catch (e) {
    console.error("Paystack init failed", e);
    return NextResponse.json(
      { error: "Payment initialization failed. Your order was saved — please try again or contact us." },
      { status: 502 }
    );
  }
}
