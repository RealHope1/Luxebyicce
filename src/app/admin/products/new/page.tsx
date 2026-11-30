import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { ProductForm } from "@/components/product-form";

export const dynamic = "force-dynamic";
export const metadata = { title: "Add product" };

export default async function NewProductPage() {
  await requireAdmin();
  const categories = await prisma.category.findMany({ where: { isActive: true }, orderBy: { position: "asc" } });

  return (
    <div className="max-w-2xl">
      <Link href="/admin/products" className="text-[12px] font-bold text-blush-700 hover:underline">← Back to products</Link>
      <h1 className="mt-2 text-2xl font-extrabold text-ink">Add product</h1>
      <div className="mt-6 bg-white rounded-2xl border border-blush-100 p-6">
        <ProductForm categories={categories.map((c) => ({ id: c.id, name: c.name }))} />
      </div>
    </div>
  );
}
