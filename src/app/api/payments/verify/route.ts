import { NextRequest, NextResponse } from "next/server";
import { verifyTransaction } from "@/lib/paystack";
import { prisma } from "@/lib/prisma";
import { completeSuccessfulPayment, failPayment } from "@/services/payment";
import { rateLimit } from "@/lib/rate-limit";

// Called by the Paystack callback page after redirect — never trust the redirect alone.
export async function GET(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  const rl = rateLimit(`verify:${ip}`, 20, 60_000);
  if (!rl.allowed) {
    return NextResponse.redirect(new URL("/checkout/callback?status=rate-limited", req.url));
  }

  const reference = req.nextUrl.searchParams.get("reference") ?? req.nextUrl.searchParams.get("trxref");
  if (!reference) {
    return NextResponse.redirect(new URL("/checkout/callback?status=invalid", req.url));
  }

  try {
    const tx = await verifyTransaction(reference);
    const payment = await prisma.payment.findUnique({ where: { reference } });
    if (!payment) {
      return NextResponse.redirect(new URL("/checkout/callback?status=not-found", req.url));
    }

    const expectedPesewas = Math.round(Number(payment.amount) * 100);
    if (tx.status === "success" && tx.amount === expectedPesewas && tx.currency === payment.currency) {
      await completeSuccessfulPayment(payment.id, tx);
      return NextResponse.redirect(new URL(`/checkout/callback?status=success&reference=${reference}`, req.url));
    }
    await failPayment(payment.id, `verify:${tx.status}`);
    return NextResponse.redirect(new URL(`/checkout/callback?status=failed&reference=${reference}`, req.url));
  } catch (e) {
    console.error("Payment verify failed", e);
    return NextResponse.redirect(new URL(`/checkout/callback?status=error&reference=${reference}`, req.url));
  }
}
