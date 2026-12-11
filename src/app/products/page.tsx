import Link from "next/link";
import type { Metadata } from "next";
import { getCategories, getProducts } from "@/lib/data";
import { ProductCard } from "@/components/product-card";
import { productQuerySchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}): Promise<Metadata> {
  const sp = await searchParams;
  const base = process.env.NEXT_PUBLIC_SITE_URL ?? "https://icceclassic.shop";
  const categorySlug = typeof sp.category === "string" ? sp.category : undefined;
  const q = typeof sp.q === "string" ? sp.q.trim() : "";

  if (categorySlug) {
    const categories = await getCategories();
    const cat = categories.find((c) => c.slug === categorySlug);
    if (cat) {
      const title = `${cat.name} in Ghana — Shop Online`;
      const description = `Shop authentic ${cat.name.toLowerCase()} online at Luxebyicce in Kumasi, Ghana. Premium quality, secure MoMo & card payments, fast delivery nationwide.`;
      return {
        title,
        description,
        alternates: { canonical: `${base}/products?category=${cat.slug}` },
        openGraph: { title, description, url: `${base}/products?category=${cat.slug}` },
      };
    }
  }
  if (q) {
    const title = `"${q}" — Search Results`;
    return { title, robots: { index: false } };
  }
  return {
    title: "Shop Luxury Fashion — Handbags, Heels & Slippers | Luxebyicce",
    description:
      "Shop premium handbags, ladies' heels, slippers and fashion accessories online at Luxebyicce. Order with MTN MoMo, Telecel Cash or card — delivered across Ghana.",
    alternates: { canonical: `${base}/products` },
  };
}

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const parsed = productQuerySchema.safeParse({
    q: sp.q,
    category: sp.category,
    minPrice: sp.minPrice,
    maxPrice: sp.maxPrice,
    inStock: sp.inStock === "1" ? true : undefined,
    sort: sp.sort,
    page: sp.page,
  });
  const query = parsed.success ? parsed.data : productQuerySchema.parse({});

  const [categories, { items, total }] = await Promise.all([
    getCategories(),
    getProducts({
      q: query.q,
      categorySlug: query.category,
      minPrice: query.minPrice,
      maxPrice: query.maxPrice,
      inStock: query.inStock,
      sort: query.sort,
      page: query.page,
      pageSize: query.pageSize,
    }),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / query.pageSize));
  const baseParams = new URLSearchParams();
  if (query.q) baseParams.set("q", query.q);
  if (query.category) baseParams.set("category", query.category);
  if (query.minPrice != null) baseParams.set("minPrice", String(query.minPrice));
  if (query.maxPrice != null) baseParams.set("maxPrice", String(query.maxPrice));
  if (query.inStock) baseParams.set("inStock", "1");
  if (query.sort !== "newest") baseParams.set("sort", query.sort);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <h1 className="text-3xl font-extrabold text-ink">
        {query.q ? `Results for "${query.q}"` : "Shop the collection"}
      </h1>
      <p className="text-[13px] text-muted mt-1">{total} product{total === 1 ? "" : "s"} found</p>

      {/* Filters */}
      <div className="mt-6 flex items-center gap-2 overflow-x-auto md:flex-wrap md:overflow-visible [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <Link
          href="/products"
          className={`shrink-0 px-4 py-2 rounded-full text-[12px] font-bold border transition ${
            !query.category ? "bg-blush-700 text-white border-blush-700" : "bg-white text-[#5c4350] border-blush-200 hover:border-blush-400"
          }`}
        >
          All
        </Link>
        {categories.map((c) => (
          <Link
            key={c.id}
            href={`/products?category=${c.slug}`}
            className={`shrink-0 px-4 py-2 rounded-full text-[12px] font-bold border transition ${
              query.category === c.slug ? "bg-blush-700 text-white border-blush-700" : "bg-white text-[#5c4350] border-blush-200 hover:border-blush-400"
            }`}
          >
            {c.name}
          </Link>
        ))}
      </div>

      {/* Sort + stock filter */}
      <form className="mt-4 flex flex-wrap items-center gap-3" action="/products" method="get">
        {query.q && <input type="hidden" name="q" value={query.q} />}
        {query.category && <input type="hidden" name="category" value={query.category} />}
        <select
          name="sort"
          defaultValue={query.sort}
          className="rounded-full border border-blush-200 bg-white px-4 py-2 text-[12px] font-semibold text-[#5c4350] outline-none focus:border-blush-400"
        >
          <option value="newest">Newest first</option>
          <option value="popular">Most popular</option>
          <option value="price-asc">Price: low to high</option>
          <option value="price-desc">Price: high to low</option>
        </select>
        <label className="flex items-center gap-2 text-[12px] font-semibold text-[#5c4350] bg-white border border-blush-200 rounded-full px-4 py-2 cursor-pointer">
          <input type="checkbox" name="inStock" value="1" defaultChecked={query.inStock} className="accent-blush-600" />
          In stock only
        </label>
        {(query.minPrice != null || query.maxPrice != null) && (
          <>
            <input type="number" name="minPrice" placeholder="Min GH₵" defaultValue={query.minPrice ?? ""} className="w-28 rounded-full border border-blush-200 bg-white px-4 py-2 text-[12px] outline-none" />
            <input type="number" name="maxPrice" placeholder="Max GH₵" defaultValue={query.maxPrice ?? ""} className="w-28 rounded-full border border-blush-200 bg-white px-4 py-2 text-[12px] outline-none" />
          </>
        )}
        <button className="bg-blush-700 hover:bg-blush-800 text-white text-[12px] font-bold px-5 py-2 rounded-full transition">Apply</button>
      </form>

      {/* Grid */}
      {items.length === 0 ? (
        <div className="mt-16 text-center py-20 bg-white rounded-3xl border border-blush-100">
          <p className="text-5xl mb-4">🛍️</p>
          <h2 className="text-xl font-bold text-ink">No products found</h2>
          <p className="text-sm text-muted mt-2">Try a different search or category.</p>
          <Link href="/products" className="inline-block mt-5 text-sm font-bold text-blush-700 hover:underline">Clear filters</Link>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
          {items.map((p) => <ProductCard key={p.id} product={p} />)}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="mt-10 flex items-center justify-center gap-2">
          {Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => {
            const params = new URLSearchParams(baseParams);
            if (n > 1) params.set("page", String(n));
            const href = `/products${params.size ? `?${params}` : ""}`;
            return (
              <Link
                key={n}
                href={href}
                className={`w-10 h-10 grid place-items-center rounded-full text-sm font-bold transition ${
                  n === query.page ? "bg-blush-700 text-white" : "bg-white border border-blush-200 text-[#5c4350] hover:border-blush-400"
                }`}
              >
                {n}
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
