import Link from "next/link";
import { ArrowRight, Sparkles, Truck, ShieldCheck, Headset, MessageCircle } from "lucide-react";
import { getBusinessSettings, whatsappLink } from "@/lib/business";
import { getCategories, getProducts, getPromotions } from "@/lib/data";
import { ProductCard } from "@/components/product-card";
import { formatCurrency } from "@/lib/utils";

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
      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-blush-100 via-blush-50 to-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20 grid lg:grid-cols-2 gap-10 items-center">
          <div>
            <p className="text-[11px] font-bold tracking-[0.24em] text-blush-600 uppercase">
              {settings.slogan}
            </p>
            <h1 className="mt-4 text-4xl sm:text-5xl lg:text-[56px] font-extrabold leading-[1.06] tracking-tight text-ink">
              Look good.<br />
              <span className="text-blush-600 italic">Feel confident.</span><br />
              Carry class.
            </h1>
            <p className="mt-5 text-[15px] text-[#6f5560] leading-relaxed max-w-md">
              Discover stylish bags, shoes, ladies&apos; slippers and accessories.
              Find the pieces that make every outfit feel special — delivered across Ghana.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/products"
                className="inline-flex items-center gap-2 bg-gradient-to-r from-blush-500 to-blush-700 text-white font-bold text-sm px-7 py-3.5 rounded-full shadow-[0_14px_28px_rgba(192,68,106,0.32)] hover:shadow-[0_18px_36px_rgba(192,68,106,0.42)] hover:-translate-y-0.5 transition"
              >
                Shop the collection <ArrowRight className="w-4 h-4" />
              </Link>
              <a
                href={whatsappLink(settings.whatsappPrimary, "Hello Luxebyicce! I'd like some styling help.")}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 bg-white border-[1.5px] border-blush-200 text-ink font-bold text-sm px-7 py-3.5 rounded-full hover:border-blush-400 hover:text-blush-700 transition"
              >
                <MessageCircle className="w-4 h-4 text-[#25D366]" /> Chat on WhatsApp
              </a>
            </div>
            <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-[11px] font-semibold text-muted">
              <span className="flex items-center gap-1.5"><Truck className="w-3.5 h-3.5 text-blush-500" /> Delivery across Ghana</span>
              <span className="flex items-center gap-1.5"><ShieldCheck className="w-3.5 h-3.5 text-blush-500" /> Secure Paystack payments</span>
              <span className="flex items-center gap-1.5"><Headset className="w-3.5 h-3.5 text-blush-500" /> Personal assistance</span>
            </div>
          </div>

          <div className="relative hidden lg:block">
            <div className="absolute -top-6 -right-4 w-64 h-64 rounded-full border-[1.5px] border-blush-300/50" />
            <div className="absolute top-10 -left-6 w-44 h-44 rounded-full border-[1.5px] border-blush-400/40" />
            <div className="relative grid grid-cols-2 gap-4">
              {["WhatsApp Image 2026-11-28 at 10.18.11 AM.jpeg", "WhatsApp Image 2026-11-28 at 10.18.15 AM (2).jpeg", "WhatsApp Image 2026-11-28 at 10.18.20 AM (1).jpeg", "WhatsApp Image 2026-11-28 at 10.18.23 AM (2).jpeg"].map((img, i) => (
                <div
                  key={img}
                  className={`rounded-3xl overflow-hidden shadow-card aspect-[3/4] ${i % 2 === 1 ? "mt-10" : ""}`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`/images/${img}`} alt="Luxebyicce style edit" className="w-full h-full object-cover" />
                </div>
              ))}
            </div>
            <div className="absolute -bottom-5 left-1/2 -translate-x-1/2 bg-white rounded-2xl shadow-lift px-6 py-3 text-center">
              <p className="text-[9px] font-bold tracking-[0.22em] text-blush-600 uppercase">The Everyday Luxe Edit</p>
              <p className="text-sm font-extrabold text-ink mt-0.5">New season styles</p>
            </div>
          </div>
        </div>
      </section>

      {/* Categories */}
      {categories.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="flex items-end justify-between mb-6">
            <div>
              <p className="text-[11px] font-bold tracking-[0.22em] text-blush-600 uppercase">Find your style</p>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-ink mt-1">Shop by category</h2>
            </div>
            <Link href="/products" className="text-sm font-bold text-blush-700 hover:text-blush-800 flex items-center gap-1">
              View all <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            {categories.map((c) => (
              <Link
                key={c.id}
                href={`/products?category=${c.slug}`}
                className="group bg-white rounded-2xl border border-blush-100 p-5 text-center hover:border-blush-300 hover:shadow-card transition"
              >
                <div className="w-14 h-14 mx-auto rounded-2xl bg-gradient-to-br from-blush-100 to-blush-200 grid place-items-center text-2xl group-hover:scale-110 transition-transform">
                  🛍️
                </div>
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
                className="relative rounded-3xl overflow-hidden bg-gradient-to-r from-blush-700 to-blush-500 text-white p-8 min-h-[160px] flex flex-col justify-center"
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
          <SectionHeader title="Featured picks" subtitle="Handpicked pieces our customers love" />
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
            {featured.items.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        </section>
      )}

      {/* New arrivals */}
      {newArrivals.items.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <SectionHeader title="New arrivals" subtitle="Fresh styles just landed" />
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
            {newArrivals.items.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        </section>
      )}

      {/* Trust / WhatsApp CTA */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="rounded-3xl bg-gradient-to-r from-blush-800 via-blush-700 to-blush-500 text-white p-8 sm:p-12 flex flex-col sm:flex-row items-center justify-between gap-6 shadow-lift">
          <div>
            <h2 className="text-2xl sm:text-3xl font-extrabold">Need help choosing?</h2>
            <p className="text-blush-100/90 text-sm mt-2 max-w-md">
              Chat with us on WhatsApp for styling advice, availability checks and order support.
            </p>
          </div>
          <a
            href={whatsappLink(settings.whatsappPrimary, "Hello Luxebyicce! I need help choosing an outfit.")}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 bg-white text-blush-800 font-bold text-sm px-7 py-3.5 rounded-full hover:bg-blush-50 transition shrink-0"
          >
            <MessageCircle className="w-4 h-4" /> Chat with Luxebyicce
          </a>
        </div>
      </section>
    </div>
  );
}

function SectionHeader({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <div className="mb-7">
      <h2 className="text-2xl sm:text-[28px] font-extrabold text-ink">{title}</h2>
      <p className="text-[13px] text-muted mt-1">{subtitle}</p>
    </div>
  );
}
