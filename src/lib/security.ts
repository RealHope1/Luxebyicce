import { createHmac, randomBytes, randomInt, timingSafeEqual } from "crypto";
import bcrypt from "bcryptjs";

const OTP_LENGTH = 6;
const OTP_TTL_MS = 5 * 60 * 1000; // 5 minutes
const MAX_ATTEMPTS = 5;
const RESEND_COOLDOWN_MS = 60 * 1000; // 60 seconds

export function generateOtp(): string {
  return randomInt(0, 10 ** OTP_LENGTH).toString().padStart(OTP_LENGTH, "0");
}

export function otpExpiresAt(): Date {
  return new Date(Date.now() + OTP_TTL_MS);
}

export function otpMaxAttempts(): number {
  return MAX_ATTEMPTS;
}

export function otpResendCooldownMs(): number {
  return RESEND_COOLDOWN_MS;
}

export function normalizePhone(phone: string): string {
  // Ghana numbers: accept 0XXXXXXXXX, +233XXXXXXXXX, 233XXXXXXXXX -> 233XXXXXXXXX
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith("0")) return `233${digits.slice(1)}`;
  if (digits.startsWith("233")) return digits;
  return digits;
}

export function isValidGhanaPhone(phone: string): boolean {
  return /^233\d{9}$/.test(normalizePhone(phone));
}

export async function hashOtp(otp: string): Promise<string> {
  return bcrypt.hash(otp, 10);
}

export async function verifyOtpHash(otp: string, hash: string): Promise<boolean> {
  return bcrypt.compare(otp, hash);
}

export function generateToken(bytes = 32): string {
  return randomBytes(bytes).toString("hex");
}

export function verifyPaystackSignature(rawBody: string, signature: string, secretKey: string): boolean {
  const expected = createHmac("sha512", secretKey).update(rawBody).digest("hex");
  try {
    const a = Buffer.from(expected, "utf8");
    const b = Buffer.from(signature, "utf8");
    return a.length === b.length && timingSafeEqual(a, b);
  } catch {
    return false;
  }
}

export function sha256(input: string): string {
  return createHmac("sha256", "lx-static").update(input).digest("hex");
}

// Meta webhook signatures: X-Hub-Signature-256 = "sha256=" + HMAC-SHA256(rawBody, appSecret)
export function verifyWhatsAppSignature(rawBody: string, signature: string, appSecret: string): boolean {
  const expected = "sha256=" + createHmac("sha256", appSecret).update(rawBody).digest("hex");
  try {
    const a = Buffer.from(expected, "utf8");
    const b = Buffer.from(signature, "utf8");
    return a.length === b.length && timingSafeEqual(a, b);
  } catch {
    return false;
  }
}
