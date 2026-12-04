import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";
import { getBusinessSettings, whatsappLink } from "@/lib/business";
import { getCategories, getProducts, getPromotions } from "@/lib/data";
import { ProductCard } from "@/components/product-card";
import { HeroCarousel } from "@/components/hero-carousel";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const settings = await getBusinessSettings();
  const [categories, featured, newArrivals, promotions] = await Promise.all([
    getCategories(),
    getProducts({ featured: true, pageSize: 8 }),
    getProducts({ isNewArrival: true, sort: "newest", pageSize: 8 }),
    getPromotions(),
  ]);

  return (
    <div>
      <HeroCarousel waLink={whatsappLink(settings.whatsappPrimary, "Hello Luxebyicce!")} />

      {/* Categories */}
      {categories.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="flex items-end justify-between mb-6">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-ink">Shop by category</h2>
            <Link href="/products" className="text-sm font-bold text-blush-700 hover:text-blush-800 flex items-center gap-1">
              View all <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            {categories.map((c, i) => (
              <Link
                key={c.id}
                href={`/products?category=${c.slug}`}
                className="group bg-white rounded-2xl border border-blush-100 p-5 text-center hover:border-blush-300 hover:shadow-card hover:-translate-y-1 transition-all duration-300 animate-fade-up"
                style={{ animationDelay: `${i * 50}ms` }}
              >
                {c.coverImage ? (
                  <div className="relative w-16 h-16 mx-auto rounded-2xl overflow-hidden group-hover:scale-105 group-hover:-rotate-2 transition-transform duration-300 shadow-sm">
                    <img src={c.coverImage} alt={c.name} className="w-full h-full object-cover" loading="lazy" />
                  </div>
                ) : (
                  <div className="w-14 h-14 mx-auto rounded-2xl bg-gradient-to-br from-blush-100 to-blush-200 grid place-items-center text-2xl group-hover:scale-110 group-hover:rotate-3 transition-transform duration-300">
                    🛍️
                  </div>
                )}
                <p className="mt-3 text-[13px] font-bold text-ink group-hover:text-blush-700">{c.name}</p>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Promotions */}
      {promotions.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-4">
          <div className="grid sm:grid-cols-2 gap-4">
            {promotions.slice(0, 2).map((p) => (
              <Link
                key={p.id}
                href={p.linkUrl ?? "/products"}
                className="relative rounded-3xl overflow-hidden bg-gradient-to-r from-blush-700 to-blush-500 text-white p-8 min-h-[150px] flex flex-col justify-center hover:scale-[1.01] transition-transform duration-300"
              >
                <Sparkles className="w-6 h-6 mb-3 text-blush-200" />
                <h3 className="text-xl font-extrabold">{p.title}</h3>
                {p.subtitle && <p className="text-sm text-blush-100/90 mt-1">{p.subtitle}</p>}
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Featured */}
      {featured.items.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <SectionHeader title="Featured" />
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
            {featured.items.map((p, i) => <ProductCard key={p.id} product={p} index={i} />)}
          </div>
        </section>
      )}

      {/* New arrivals */}
      {newArrivals.items.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <SectionHeader title="New arrivals" />
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
            {newArrivals.items.map((p, i) => <ProductCard key={p.id} product={p} index={i} />)}
          </div>
        </section>
      )}
    </div>
  );
}

function SectionHeader({ title }: { title: string }) {
  return (
    <div className="mb-7">
      <h2 className="text-2xl sm:text-[28px] font-extrabold text-ink">{title}</h2>
    </div>
  );
}
