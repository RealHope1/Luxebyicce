import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { ProductForm } from "@/components/product-form";

export const dynamic = "force-dynamic";
export const metadata = { title: "Edit product" };

export default async function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const [product, categories] = await Promise.all([
    prisma.product.findUnique({ where: { id }, include: { images: true, variants: true } }),
    prisma.category.findMany({ where: { isActive: true }, orderBy: { position: "asc" } }),
  ]);
  if (!product) notFound();

  const sizes = [...new Set(product.variants.map((v) => (v.options as { size?: string })?.size).filter(Boolean))].join(", ");
  const colors = [...new Set(product.variants.map((v) => (v.options as { color?: string })?.color).filter(Boolean))].join(", ");

  return (
    <div className="max-w-2xl">
      <Link href="/admin/products" className="text-[12px] font-bold text-blush-700 hover:underline">← Back to products</Link>
      <h1 className="mt-2 text-2xl font-extrabold text-ink">Edit: {product.name}</h1>
      <div className="mt-6 bg-white rounded-2xl border border-blush-100 p-6">
        <ProductForm
          categories={categories.map((c) => ({ id: c.id, name: c.name }))}
          product={{
            id: product.id,
            name: product.name,
            slug: product.slug,
            sku: product.sku,
            description: product.description ?? "",
            categoryId: product.categoryId,
            price: Number(product.price),
            compareAtPrice: product.compareAtPrice ? Number(product.compareAtPrice) : null,
            stockQuantity: product.stockQuantity,
            status: product.status,
            isFeatured: product.isFeatured,
            isNewArrival: product.isNewArrival,
            imageUrl: product.images[0]?.url ?? "",
            sizes,
            colors,
          }}
        />
      </div>
    </div>
  );
}
