import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { otpSchema } from "@/lib/validation";
import { verifyOtpHash, normalizePhone } from "@/lib/security";
import { createSession, logAuthEvent, ADMIN_ROLES } from "@/lib/auth";
import { rateLimit } from "@/lib/rate-limit";
import { isDbConfigured } from "@/lib/env";

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  const rl = rateLimit(`otpverify:${ip}`, 15, 10 * 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many attempts. Try again later." }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const parsed = otpSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid code" }, { status: 400 });
  }

  if (!isDbConfigured) {
    return NextResponse.json({ error: "Sign-in is temporarily unavailable." }, { status: 503 });
  }

  const phone = normalizePhone(parsed.data.phone);
  const otp = await prisma.otpCode.findUnique({ where: { phone } });

  // Uniform error to prevent enumeration / probing.
  const invalid = () =>
    NextResponse.json({ error: "Invalid or expired code. Request a new one." }, { status: 400 });

  if (!otp || otp.consumedAt || otp.expiresAt < new Date()) {
    await logAuthEvent("OTP_VERIFY_FAILED", phone);
    return invalid();
  }
  if (otp.attempts >= 5) {
    await logAuthEvent("OTP_LOCKED", phone);
    return invalid();
  }

  const ok = await verifyOtpHash(parsed.data.code, otp.codeHash);
  if (!ok) {
    await prisma.otpCode.update({
      where: { id: otp.id },
      data: { attempts: { increment: 1 } },
    });
    await logAuthEvent("OTP_VERIFY_FAILED", phone);
    return invalid();
  }

  // Mark consumed — OTPs are single-use.
  await prisma.otpCode.update({
    where: { id: otp.id },
    data: { consumedAt: new Date() },
  });

  // Find or create profile + customer role.
  let profile = await prisma.profile.findUnique({ where: { phone } });
  if (!profile) {
    profile = await prisma.profile.create({
      data: { phone, roles: { create: { role: "CUSTOMER" } } },
    });
  }
  // Ensure the customer role exists (idempotent).
  await prisma.profileRole.upsert({
    where: { profileId_role: { profileId: profile.id, role: "CUSTOMER" } },
    create: { profileId: profile.id, role: "CUSTOMER" },
    update: {},
  });

  // Admin scope requires an admin role — checked server-side before issuing a session.
  if (parsed.data.scope === "admin") {
    const roles = await prisma.profileRole.findMany({ where: { profileId: profile.id } });
    if (!roles.some((r) => ADMIN_ROLES.includes(r.role))) {
      await logAuthEvent("ADMIN_LOGIN_DENIED", phone, profile.id);
      return NextResponse.json(
        { error: "This number is not registered as an admin. Use the customer login instead." },
        { status: 403 }
      );
    }
  }

  await createSession(profile.id);
  await logAuthEvent(parsed.data.scope === "admin" ? "ADMIN_LOGIN" : "LOGIN", phone, profile.id);

  return NextResponse.json({
    ok: true,
    profile: { id: profile.id, phone: profile.phone, fullName: profile.fullName },
  });
}
