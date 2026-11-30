import { z } from "zod";
import { isValidGhanaPhone } from "@/lib/security";

export const phoneSchema = z
  .string()
  .min(9)
  .refine(isValidGhanaPhone, "Enter a valid Ghana phone number (e.g. 024 123 4567)");

export const otpSchema = z.object({
  phone: phoneSchema,
  code: z.string().regex(/^\d{6}$/, "Enter the 6-digit code"),
  scope: z.enum(["customer", "admin"]).optional(),
});

export const checkoutSchema = z.object({
  customerName: z.string().min(2, "Full name is required").max(120),
  phone: phoneSchema,
  email: z.string().email("Valid email required").optional().or(z.literal("")),
  address: z.string().min(5, "Delivery address is required").max(300),
  region: z.string().min(2, "Region is required").max(80),
  city: z.string().min(2, "City or town is required").max(80),
  instructions: z.string().max(300).optional().or(z.literal("")),
  couponCode: z.string().max(40).optional().or(z.literal("")),
  items: z
    .array(
      z.object({
        productId: z.string().uuid(),
        variantId: z.string().uuid().optional(),
        quantity: z.number().int().min(1).max(20),
      })
    )
    .min(1, "Cart is empty")
    .max(50),
});

export const productQuerySchema = z.object({
  q: z.string().max(100).optional(),
  category: z.string().max(60).optional(),
  minPrice: z.coerce.number().min(0).optional(),
  maxPrice: z.coerce.number().min(0).optional(),
  inStock: z.coerce.boolean().optional(),
  sort: z.enum(["newest", "price-asc", "price-desc", "popular"]).default("newest"),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(48).default(12),
});

export const reviewSchema = z.object({
  productId: z.string().uuid(),
  rating: z.number().int().min(1).max(5),
  comment: z.string().min(4).max(1000),
});

export const addressSchema = z.object({
  label: z.string().min(1).max(40),
  address: z.string().min(5).max(300),
  region: z.string().min(2).max(80),
  city: z.string().min(2).max(80),
  isDefault: z.boolean().optional(),
});
