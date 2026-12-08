import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { getAdProducts, generateAdCopy } from "@/services/ads";
import { getBusinessSettings } from "@/lib/business";
import { isWhatsAppConfigured } from "@/lib/env";
import { CampaignBuilder, type BuilderProduct } from "@/components/campaign-builder";
import { ArrowLeft } from "lucide-react";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin · New ad campaign" };

export default async function NewCampaignPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; promo?: string; new?: string; q?: string }>;
}) {
  await requireAdmin();
  const sp = await searchParams;

  const filters = {
    categorySlug: sp.category ?? "",
    promoOnly: sp.promo === "1",
    newArrivalsOnly: sp.new === "1",
    search: sp.q ?? "",
  };

  const [categories, products, subscriberCount, settings] = await Promise.all([
    prisma.category.findMany({ where: { isActive: true }, orderBy: { position: "asc" }, select: { slug: true, name: true } }),
    getAdProducts({
      categorySlug: filters.categorySlug || undefined,
      promoOnly: filters.promoOnly || undefined,
      newArrivalsOnly: filters.newArrivalsOnly || undefined,
      search: filters.search || undefined,
    }),
    prisma.whatsAppSubscriber.count({ where: { optedIn: true } }),
    getBusinessSettings(),
  ]);

  const builderProducts: BuilderProduct[] = products.map((p, i) => ({
    id: p.id,
    name: p.name,
    category: p.category,
    price: p.price,
    compareAtPrice: p.compareAtPrice,
    discountPct: p.discountPct,
    imageUrl: p.imageUrl,
    url: p.url,
    adCopy: generateAdCopy(p, i, settings.storeName),
  }));

  const chip = (active: boolean) =>
    `text-[12px] font-bold px-4 py-2 rounded-full border transition ${active ? "bg-plum-900 text-white border-plum-900" : "bg-white text-[#5c4350] border-blush-200 hover:border-blush-400"}`;

  return (
    <div>
      <Link href="/admin/ads" className="inline-flex items-center gap-1.5 text-[12px] font-bold text-muted hover:text-blush-700 mb-4">
        <ArrowLeft className="w-3.5 h-3.5" /> Back to campaigns
      </Link>
      <h2 className="text-xl font-extrabold text-ink mb-1">New WhatsApp ad campaign</h2>
      <p className="text-[12px] text-muted mb-6">
        Products are pulled live from your catalogue — images, prices, discounts and product links are never invented.
      </p>

      {/* Filters */}
      <form method="get" className="bg-white rounded-2xl border border-blush-100 p-4 mb-6 flex flex-wrap items-center gap-2">
        <input name="q" defaultValue={filters.search} placeholder="Search products…" className="rounded-full border border-blush-200 bg-blush-50 px-4 py-2 text-[12.5px] outline-none focus:border-blush-400 w-44" />
        <select name="category" defaultValue={filters.categorySlug} className="rounded-full border border-blush-200 bg-blush-50 px-4 py-2 text-[12.5px] outline-none focus:border-blush-400">
          <option value="">All categories</option>
          {categories.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
        </select>
        <label className={`flex items-center gap-2 px-4 py-2 rounded-full border cursor-pointer ${filters.promoOnly ? chip(true) : chip(false)}`}>
          <input type="checkbox" name="promo" value="1" defaultChecked={filters.promoOnly} className="accent-blush-600" /> On promotion
        </label>
        <label className={`flex items-center gap-2 px-4 py-2 rounded-full border cursor-pointer ${filters.newArrivalsOnly ? chip(true) : chip(false)}`}>
          <input type="checkbox" name="new" value="1" defaultChecked={filters.newArrivalsOnly} className="accent-blush-600" /> New arrivals
        </label>
        <button className="text-[12px] font-bold text-white bg-blush-700 px-5 py-2 rounded-full hover:bg-blush-800 transition">Apply filters</button>
        <Link href="/admin/ads/new" className="text-[12px] font-bold text-muted hover:text-ink px-2">Reset</Link>
      </form>

      {builderProducts.length === 0 ? (
        <div className="bg-white rounded-2xl border border-blush-100 p-10 text-center">
          <p className="text-[14px] font-bold text-ink">No products match these filters.</p>
          <p className="text-[12px] text-muted mt-1">Try widening the filters — only ACTIVE, in-stock products can be advertised.</p>
        </div>
      ) : (
        <CampaignBuilder
          products={builderProducts}
          subscriberCount={subscriberCount}
          filters={filters}
          whatsappConfigured={isWhatsAppConfigured}
        />
      )}
    </div>
  );
}
