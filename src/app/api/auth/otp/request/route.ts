import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  generateOtp,
  hashOtp,
  isValidGhanaPhone,
  normalizePhone,
  otpExpiresAt,
  otpMaxAttempts,
  otpResendCooldownMs,
} from "@/lib/security";
import { sendOtpWhatsApp } from "@/lib/whatsapp";
import { logAuthEvent } from "@/lib/auth";
import { rateLimit } from "@/lib/rate-limit";
import { env, isDbConfigured } from "@/lib/env";

const GENERIC_RESPONSE = { ok: true, message: "If this number can receive WhatsApp messages, a code is on its way." };

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";

  // Rate limit: 5 OTP requests per phone per 10 min, 20 per IP per 10 min.
  let body: { phone?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const phone = normalizePhone(body.phone ?? "");
  if (!isValidGhanaPhone(phone)) {
    return NextResponse.json({ error: "Enter a valid Ghana phone number (e.g. 024 123 4567)." }, { status: 400 });
  }

  const ipLimit = rateLimit(`otp:ip:${ip}`, 20, 10 * 60_000);
  const phoneLimit = rateLimit(`otp:phone:${phone}`, 5, 10 * 60_000);
  if (!ipLimit.allowed || !phoneLimit.allowed) {
    return NextResponse.json(
      { error: `Too many attempts. Try again in ${Math.max(ipLimit.retryAfterSeconds, phoneLimit.retryAfterSeconds)}s.` },
      { status: 429 }
    );
  }

  if (!isDbConfigured) {
    return NextResponse.json({ error: "Sign-in is temporarily unavailable. Please try again later." }, { status: 503 });
  }

  const existing = await prisma.otpCode.findUnique({ where: { phone } });
  if (existing?.lastSentAt && Date.now() - existing.lastSentAt.getTime() < otpResendCooldownMs()) {
    return NextResponse.json(
      { error: `Please wait ${Math.ceil((otpResendCooldownMs() - (Date.now() - existing.lastSentAt.getTime())) / 1000)}s before requesting a new code.` },
      { status: 429 }
    );
  }

  const code = generateOtp();
  const codeHash = await hashOtp(code);

  await prisma.otpCode.upsert({
    where: { phone },
    create: {
      phone,
      codeHash,
      purpose: "LOGIN",
      attempts: 0,
      expiresAt: otpExpiresAt(),
      lastSentAt: new Date(),
    },
    update: {
      codeHash,
      attempts: 0,
      expiresAt: otpExpiresAt(),
      consumedAt: null,
      lastSentAt: new Date(),
    },
  });

  await logAuthEvent("OTP_REQUESTED", phone);

  const sent = await sendOtpWhatsApp(phone, code);
  if (!sent.ok) {
    console.error("WhatsApp OTP send failed", sent.error);
    // Do not leak whether the number exists; still return generic success but log for ops.
    if (env.NODE_ENV === "development") {
      console.log(`[DEV] OTP for ${phone}: ${code}`);
      return NextResponse.json({ ...GENERIC_RESPONSE, devCode: code });
    }
  } else if (env.NODE_ENV === "development") {
    console.log(`[DEV] OTP for ${phone}: ${code}`);
    return NextResponse.json({ ...GENERIC_RESPONSE, devCode: code });
  }

  return NextResponse.json(GENERIC_RESPONSE);
}
