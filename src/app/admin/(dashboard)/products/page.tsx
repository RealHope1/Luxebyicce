import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { formatCurrency } from "@/lib/utils";
import { Plus } from "lucide-react";
import { deleteProduct } from "./actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin · Products" };

export default async function AdminProductsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  await requireAdmin();
  const sp = await searchParams;
  const q = sp.q?.trim();

  const products = await prisma.product.findMany({
    where: q
      ? { OR: [{ name: { contains: q, mode: "insensitive" } }, { sku: { contains: q, mode: "insensitive" } }] }
      : {},
    include: { category: true, images: { take: 1 } },
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  return (
    <div>
      <div className="flex items-center justify-between mb-5">
        <form className="flex gap-2">
          <input name="q" defaultValue={q ?? ""} placeholder="Search name or SKU…" className="rounded-full border border-blush-200 bg-white px-4 py-2 text-[13px] outline-none focus:border-blush-400 w-64" />
          <button className="bg-ink text-white text-[12px] font-bold px-4 py-2 rounded-full">Search</button>
        </form>
        <Link href="/admin/products/new" className="inline-flex items-center gap-1.5 bg-blush-700 hover:bg-blush-800 text-white text-[12px] font-bold px-5 py-2.5 rounded-full transition">
          <Plus className="w-4 h-4" /> Add product
        </Link>
      </div>

      <div className="bg-white rounded-2xl border border-blush-100 overflow-x-auto">
        <table className="w-full text-[13px]">
          <thead className="bg-blush-50 text-left text-[10px] font-bold tracking-[0.14em] uppercase text-muted">
            <tr>
              <th className="px-5 py-3">Product</th>
              <th className="px-5 py-3">Category</th>
              <th className="px-5 py-3">Price</th>
              <th className="px-5 py-3">Stock</th>
              <th className="px-5 py-3">Status</th>
              <th className="px-5 py-3"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-blush-50">
            {products.map((p) => (
              <tr key={p.id} className="hover:bg-blush-50/40">
                <td className="px-5 py-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-blush-100 overflow-hidden shrink-0">
                      {p.images[0] ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={p.images[0].url} alt="" className="w-full h-full object-cover" />
                      ) : null}
                    </div>
                    <div>
                      <p className="font-bold text-ink">{p.name}</p>
                      <p className="text-[11px] text-muted">{p.sku}</p>
                    </div>
                  </div>
                </td>
                <td className="px-5 py-3 text-[#5c4350]">{p.category.name}</td>
                <td className="px-5 py-3 font-bold text-blush-700">{formatCurrency(Number(p.price))}</td>
                <td className="px-5 py-3">
                  <span className={p.stockQuantity <= 0 ? "text-red-600 font-bold" : p.stockQuantity <= 5 ? "text-amber-600 font-bold" : "text-ink"}>
                    {p.stockQuantity}
                  </span>
                </td>
                <td className="px-5 py-3">
                  <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full ${
                    p.status === "ACTIVE" ? "bg-green-100 text-green-700" : p.status === "DRAFT" ? "bg-amber-100 text-amber-700" : "bg-muted/20 text-muted"
                  }`}>
                    {p.status}
                  </span>
                </td>
                <td className="px-5 py-3 text-right whitespace-nowrap">
                  <Link href={`/admin/products/${p.id}/edit`} className="text-[12px] font-bold text-blush-700 hover:underline">Edit</Link>
                  <form action={async () => { "use server"; await deleteProduct(p.id); }} className="inline ml-3">
                    <button className="text-[12px] font-bold text-red-500 hover:underline">Remove</button>
                  </form>
                </td>
              </tr>
            ))}
            {products.length === 0 && (
              <tr><td colSpan={6} className="px-5 py-10 text-center text-muted">No products found.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
