import { describe, it, expect } from "vitest";
import { normalizePhone, isValidGhanaPhone, verifyPaystackSignature } from "@/lib/security";
import { generateOrderNumber, formatCurrency } from "@/lib/utils";
import { checkoutSchema } from "@/lib/validation";
import { createHmac } from "crypto";

describe("normalizePhone", () => {
  it("converts local format to international", () => {
    expect(normalizePhone("0241234567")).toBe("233241234567");
    expect(normalizePhone("+233 24 123 4567")).toBe("233241234567");
    expect(normalizePhone("233241234567")).toBe("233241234567");
  });
});

describe("isValidGhanaPhone", () => {
  it("accepts valid Ghana numbers", () => {
    expect(isValidGhanaPhone("0241234567")).toBe(true);
    expect(isValidGhanaPhone("+233551234567")).toBe(true);
  });
  it("rejects invalid numbers", () => {
    expect(isValidGhanaPhone("12345")).toBe(false);
    expect(isValidGhanaPhone("+15551234567")).toBe(false);
    expect(isValidGhanaPhone("024123")).toBe(false);
  });
});

describe("verifyPaystackSignature", () => {
  const secret = "sk_test_secret";
  it("accepts a valid signature", () => {
    const body = JSON.stringify({ event: "charge.success", data: { reference: "ref_1" } });
    const sig = createHmac("sha512", secret).update(body).digest("hex");
    expect(verifyPaystackSignature(body, sig, secret)).toBe(true);
  });
  it("rejects tampered body or wrong secret", () => {
    const body = JSON.stringify({ event: "charge.success" });
    const sig = createHmac("sha512", secret).update(body).digest("hex");
    expect(verifyPaystackSignature(body + "x", sig, secret)).toBe(false);
    expect(verifyPaystackSignature(body, sig, "wrong")).toBe(false);
    expect(verifyPaystackSignature(body, "nothex", secret)).toBe(false);
  });
});

describe("generateOrderNumber", () => {
  it("produces LB-prefixed unique references", () => {
    const a = generateOrderNumber();
    const b = generateOrderNumber();
    expect(a).toMatch(/^LB-[A-Z0-9]+-[A-Z0-9]+$/);
    expect(a).not.toBe(b);
  });
});

describe("formatCurrency", () => {
  it("formats GHS amounts", () => {
    expect(formatCurrency(450)).toContain("450");
    expect(formatCurrency(1234.5)).toContain("1,234.50");
  });
});

describe("checkoutSchema", () => {
  const valid = {
    customerName: "Ama Mensah",
    phone: "0241234567",
    email: "",
    address: "12 Oxford Street, Adum",
    region: "Ashanti",
    city: "Kumasi",
    items: [{ productId: "11111111-1111-4111-8111-111111111111", quantity: 2 }],
  };
  it("accepts valid checkout", () => {
    expect(checkoutSchema.safeParse(valid).success).toBe(true);
  });
  it("rejects empty cart and bad phone", () => {
    expect(checkoutSchema.safeParse({ ...valid, items: [] }).success).toBe(false);
    expect(checkoutSchema.safeParse({ ...valid, phone: "123" }).success).toBe(false);
    expect(checkoutSchema.safeParse({ ...valid, customerName: "" }).success).toBe(false);
  });
});
