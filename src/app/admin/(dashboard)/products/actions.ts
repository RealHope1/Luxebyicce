"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireAdmin, logAudit, hasRole } from "@/lib/auth";
import { z } from "zod";

const productSchema = z.object({
  name: z.string().min(2).max(160),
  slug: z.string().min(2).max(160).regex(/^[a-z0-9-]+$/),
  sku: z.string().min(2).max(60),
  description: z.string().max(5000).optional().or(z.literal("")),
  categoryId: z.string().uuid(),
  price: z.coerce.number().min(0),
  compareAtPrice: z.coerce.number().min(0).optional().or(z.literal("")),
  stockQuantity: z.coerce.number().int().min(0),
  status: z.enum(["DRAFT", "ACTIVE", "ARCHIVED"]),
  isFeatured: z.boolean().optional(),
  isNewArrival: z.boolean().optional(),
  imageUrl: z.string().url().optional().or(z.literal("")),
  sizes: z.string().optional(), // comma separated
  colors: z.string().optional(),
});

export async function createProduct(formData: FormData) {
  const profile = await requireAdmin();
  const parsed = productSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid product data" };
  const d = parsed.data;

  try {
    const product = await prisma.product.create({
      data: {
        name: d.name,
        slug: d.slug,
        sku: d.sku.toUpperCase(),
        description: d.description || null,
        categoryId: d.categoryId,
        price: d.price,
        compareAtPrice: d.compareAtPrice === "" ? null : d.compareAtPrice,
        stockQuantity: d.stockQuantity,
        status: d.status,
        isFeatured: d.isFeatured ?? false,
        isNewArrival: d.isNewArrival ?? false,
        images: d.imageUrl ? { create: [{ url: d.imageUrl, position: 0 }] } : undefined,
        variants: { create: buildVariants(d.sizes, d.colors) ?? [] },
      },
    });
    await logAudit(profile.id, profile.roles[0]?.role, "PRODUCT_CREATE", "product", product.id, { name: d.name });
  } catch (e) {
    return { error: e instanceof Error && e.message.includes("Unique") ? "Slug or SKU already exists." : "Could not create product." };
  }
  revalidatePath("/admin/products");
  revalidateTag("products", "max"); revalidateTag("product-by-slug", "max"); revalidateTag("related-products", "max"); revalidateTag("categories", "max");
  redirect("/admin/products");
}

export async function updateProduct(id: string, formData: FormData) {
  const profile = await requireAdmin();
  const parsed = productSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid product data" };
  const d = parsed.data;

  try {
    await prisma.$transaction(async (tx) => {
      await tx.product.update({
        where: { id },
        data: {
          name: d.name,
          slug: d.slug,
          sku: d.sku.toUpperCase(),
          description: d.description || null,
          categoryId: d.categoryId,
          price: d.price,
          compareAtPrice: d.compareAtPrice === "" ? null : d.compareAtPrice,
          stockQuantity: d.stockQuantity,
          status: d.status,
          isFeatured: d.isFeatured ?? false,
          isNewArrival: d.isNewArrival ?? false,
        },
      });
      // Replace variants
      await tx.productVariant.deleteMany({ where: { productId: id } });
      const variants = buildVariants(d.sizes, d.colors);
      if (variants) {
        await tx.productVariant.createMany({
          data: variants.map((v) => ({ ...v, productId: id })),
        });
      }
      if (d.imageUrl) {
        const existing = await tx.productImage.findFirst({ where: { productId: id, position: 0 } });
        if (existing) await tx.productImage.update({ where: { id: existing.id }, data: { url: d.imageUrl } });
        else await tx.productImage.create({ data: { productId: id, url: d.imageUrl, position: 0 } });
      }
    });
    await logAudit(profile.id, profile.roles[0]?.role, "PRODUCT_UPDATE", "product", id);
  } catch (e) {
    return { error: "Could not update product." };
  }
  revalidatePath("/admin/products");
  revalidateTag("products", "max"); revalidateTag("product-by-slug", "max"); revalidateTag("related-products", "max"); revalidateTag("categories", "max");
  redirect("/admin/products");
}

export async function deleteProduct(id: string) {
  const profile = await requireAdmin();
  if (!hasRole(profile, ["SUPER_ADMIN", "STORE_ADMIN"])) return { error: "Insufficient permissions" };
  await prisma.product.update({ where: { id }, data: { status: "ARCHIVED" } });
  await logAudit(profile.id, profile.roles[0]?.role, "PRODUCT_ARCHIVE", "product", id);
  revalidatePath("/admin/products");
  revalidateTag("products", "max"); revalidateTag("product-by-slug", "max"); revalidateTag("related-products", "max"); revalidateTag("categories", "max");
  return { ok: true };
}

function buildVariants(sizes?: string, colors?: string) {
  const sizeList = (sizes ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  const colorList = (colors ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  if (sizeList.length === 0 && colorList.length === 0) return undefined;

  const combos: { name: string; options: Record<string, string> }[] = [];
  if (colorList.length && sizeList.length) {
    for (const c of colorList) for (const s of sizeList) combos.push({ name: `${c} / ${s}`, options: { color: c, size: s } });
  } else if (sizeList.length) {
    for (const s of sizeList) combos.push({ name: s, options: { size: s } });
  } else {
    for (const c of colorList) combos.push({ name: c, options: { color: c } });
  }
  return combos.map((c) => ({ name: c.name, options: c.options, stock: 0 }));
}
