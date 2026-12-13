import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Sparkles, MapPin, MessageCircle, ShieldCheck, Truck } from "lucide-react";
import { getBusinessSettings, whatsappLink } from "@/lib/business";
import { getCategories, getProducts, getPromotions } from "@/lib/data";
import { ProductCard } from "@/components/product-card";
import { HeroCarousel } from "@/components/hero-carousel";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const settings = await getBusinessSettings();
  const [categories, featured, newArrivals, promotions] = await Promise.all([
    getCategories(),
    getProducts({ featured: true, pageSize: 12 }),
    getProducts({ isNewArrival: true, sort: "newest", pageSize: 12 }),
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
                    <Image src={c.coverImage} alt={c.name} fill sizes="64px" className="object-cover" />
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
          <SectionHeader
            eyebrow="The Edit"
            title="Featured"
            subtitle="Handpicked pieces from the Luxebyicce collection — modern silhouettes, heirloom quality."
          />
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
            {featured.items.map((p, i) => <ProductCard key={p.id} product={p} index={i} />)}
          </div>
        </section>
      )}

      {/* New arrivals */}
      {newArrivals.items.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <SectionHeader
            eyebrow="Just Landed"
            title="New arrivals"
            subtitle="Fresh from the studio — be the first to wear what's next."
          />
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
            {newArrivals.items.map((p, i) => <ProductCard key={p.id} product={p} index={i} />)}
          </div>
        </section>
      )}

      {/* Brand story */}
      <section className="bg-gradient-to-br from-blush-50 via-white to-plum-50/40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="grid lg:grid-cols-2 gap-10 items-center">
            <div>
              <SectionHeader
                eyebrow="Our Story"
                title={`The house of ${settings.storeName}`}
                subtitle="Born in Kumasi, built for women who refuse to blend in."
              />
              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-[#5c4350]">
                <p>
                  {settings.storeName} started with a simple belief — that every woman deserves to feel like
                  the main character, not a supporting act. What began as a small collection of carefully
                  sourced handbags and heels in Kumasi has grown into a destination for timeless pieces that
                  outlive trends.
                </p>
                <p>
                  Every piece in our store is handpicked for quality, priced honestly, and delivered across
                  Ghana. No endless scrolling through lookalike listings — just real products, real photos,
                  and a team you can actually talk to on WhatsApp.
                </p>
              </div>
              <div className="mt-7 grid sm:grid-cols-3 gap-4">
                {[
                  { icon: ShieldCheck, title: "Quality checked", text: "Every piece inspected before it reaches you" },
                  { icon: Truck, title: "Ghana-wide delivery", text: "Fast, tracked delivery to your door" },
                  { icon: MessageCircle, title: "WhatsApp concierge", text: "Real humans, quick answers, easy reordering" },
                ].map(({ icon: Icon, title, text }) => (
                  <div key={title} className="bg-white rounded-2xl border border-blush-100 p-4">
                    <Icon className="w-5 h-5 text-blush-600" />
                    <p className="mt-2 text-[13px] font-extrabold text-ink">{title}</p>
                    <p className="mt-0.5 text-[12px] text-muted leading-snug">{text}</p>
                  </div>
                ))}
              </div>
              <a
                href={whatsappLink(settings.whatsappPrimary, `Hello ${settings.storeName}! I'd like to know more about your collection.`)}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-7 inline-flex items-center gap-2 bg-gradient-to-r from-blush-500 to-blush-700 text-white font-bold text-sm px-7 py-3.5 rounded-full hover:opacity-95 transition shadow-card"
              >
                <MessageCircle className="w-4 h-4" /> Chat with us on WhatsApp
              </a>
            </div>

            {/* Visit us */}
            <div className="bg-white rounded-3xl border border-blush-100 overflow-hidden shadow-card">
              <div className="relative h-64 sm:h-80">
                <iframe
                  title={`Map to ${settings.storeName}`}
                  src={`https://www.google.com/maps?q=${encodeURIComponent(`${settings.storeName} ${settings.location}`)}&output=embed`}
                  className="absolute inset-0 w-full h-full border-0"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  allowFullScreen
                />
              </div>
              <div className="p-6">
                <p className="flex items-center gap-2 text-[13px] font-extrabold text-ink">
                  <MapPin className="w-4 h-4 text-blush-600" /> Visit the showroom
                </p>
                <p className="mt-1.5 text-[13px] text-[#5c4350] leading-relaxed">
                  See, touch and try before you buy — our showroom is in {settings.location}.
                  {settings.googleBusinessUrl && (
                    <>
                      {" "}
                      <a href={settings.googleBusinessUrl} target="_blank" rel="noopener noreferrer" className="font-bold text-blush-700 hover:underline">
                        Find us on Google
                      </a>
                      .
                    </>
                  )}
                </p>
                <Link
                  href="/products"
                  className="mt-4 inline-flex items-center gap-1.5 text-[12px] font-bold tracking-wide text-blush-700 hover:text-blush-800 border-b border-blush-300 hover:border-blush-600 pb-0.5 transition-colors"
                >
                  SHOP THE COLLECTION <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

function SectionHeader({ eyebrow, title, subtitle }: { eyebrow: string; title: string; subtitle?: string }) {
  return (
    <div className="mb-8">
      <div className="flex items-center gap-3">
        <span className="h-px w-8 bg-blush-400" />
        <p className="text-[10px] font-bold tracking-[0.32em] uppercase text-blush-600">{eyebrow}</p>
        <span className="h-px flex-1 bg-gradient-to-r from-blush-200 to-transparent" />
      </div>
      <div className="mt-3 flex items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl sm:text-[28px] font-extrabold text-ink tracking-tight">{title}</h2>
          {subtitle && <p className="mt-1.5 text-sm text-muted max-w-lg">{subtitle}</p>}
        </div>
        <Link
          href="/products"
          className="shrink-0 hidden sm:inline-flex items-center gap-1.5 text-[12px] font-bold tracking-wide text-blush-700 hover:text-blush-800 border-b border-blush-300 hover:border-blush-600 pb-0.5 transition-colors"
        >
          VIEW ALL <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>
    </div>
  );
}
