import { describe, it, expect } from "vitest";
import { normalizePhone, isValidGhanaPhone, verifyPaystackSignature, verifyWhatsAppSignature } from "@/lib/security";
import { generateOrderNumber, formatCurrency } from "@/lib/utils";
import { checkoutSchema } from "@/lib/validation";
import { generateAdCopy, toAdProduct } from "@/services/ads";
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

describe("verifyWhatsAppSignature", () => {
  const secret = "app-secret";
  it("accepts a valid sha256 signature", () => {
    const body = JSON.stringify({ object: "whatsapp_business_account" });
    const sig = "sha256=" + createHmac("sha256", secret).update(body).digest("hex");
    expect(verifyWhatsAppSignature(body, sig, secret)).toBe(true);
  });
  it("rejects tampered body or wrong secret", () => {
    const body = "{}";
    const sig = "sha256=" + createHmac("sha256", secret).update(body).digest("hex");
    expect(verifyWhatsAppSignature(body + "x", sig, secret)).toBe(false);
    expect(verifyWhatsAppSignature(body, sig, "wrong")).toBe(false);
    expect(verifyWhatsAppSignature(body, "sha256=bad", secret)).toBe(false);
  });
});

describe("toAdProduct", () => {
  const base = {
    id: "p1",
    name: "Test Bag",
    slug: "test-bag",
    description: "Nice bag.",
    price: 350,
    compareAtPrice: 480,
    status: "ACTIVE",
    isFeatured: false,
    isNewArrival: false,
    stockQuantity: 5,
    soldCount: 0,
    categoryId: "c1",
    sku: "SKU1",
    createdAt: new Date(),
    updatedAt: new Date(),
    images: [{ url: "https://example.com/img.jpg", alt: null, position: 0 }],
    category: { id: "c1", name: "Handbags", slug: "handbags", description: null, imageUrl: null, position: 1, isActive: true, createdAt: new Date(), updatedAt: new Date() },
  } as unknown as Parameters<typeof toAdProduct>[0];

  it("computes discount and product URL", () => {
    const ad = toAdProduct(base);
    expect(ad.discountPct).toBe(27);
    expect(ad.url).toContain("/products/test-bag?ref=whatsapp");
    expect(ad.imageUrl).toBe("https://example.com/img.jpg");
  });
  it("handles no sale price", () => {
    const ad = toAdProduct({ ...base, compareAtPrice: null });
    expect(ad.discountPct).toBe(0);
    expect(ad.compareAtPrice).toBeNull();
  });
});

describe("generateAdCopy", () => {
  const ad = {
    id: "p1", name: "Ladies Bag", slug: "ladies-bag", description: "Elegant everyday bag.",
    price: 179, compareAtPrice: 250, discountPct: 28, imageUrl: null,
    url: "https://icceclassic.shop/products/ladies-bag?ref=whatsapp",
    category: "Handbags", isNewArrival: false, stockQuantity: 3,
  };
  it("includes name, both prices, discount and CTA", () => {
    const copy = generateAdCopy(ad, 2, "Luxebyicce");
    expect(copy).toContain("*Ladies Bag*");
    expect(copy).toContain("~GH₵250~");
    expect(copy).toContain("*GH₵179*");
    expect(copy).toContain("28% OFF");
    expect(copy).toMatch(/SHOP NOW|Order today|promo pricing|Secure checkout/);
    expect(copy).toContain("_Luxebyicce · Handbags · In stock_");
  });
  it("omits strikethrough when there is no sale", () => {
    const copy = generateAdCopy({ ...ad, compareAtPrice: null, discountPct: 0 }, 2, "Luxebyicce");
    expect(copy).not.toContain("~GH₵");
    expect(copy).toContain("*GH₵179*");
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
