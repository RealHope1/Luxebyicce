import { notFound } from "next/navigation";
import Link from "next/link";
import { getProductBySlug, getProducts, getRelatedProducts } from "@/lib/data";
import { formatCurrency, jsonLdScript } from "@/lib/utils";
import { ProductCard } from "@/components/product-card";
import { ProductPurchase } from "@/components/product-purchase";
import { Stars } from "@/components/stars";
import { productAdText, whatsappShareUrl } from "@/lib/share";
import { getBusinessSettings } from "@/lib/business";
import { MessageCircle } from "lucide-react";

export const revalidate = 300;
export const dynamicParams = true;

export async function generateStaticParams() {
  try {
    const { items } = await getProducts({ pageSize: 200 });
    return items.map((p) => ({ slug: p.slug }));
  } catch {
    return [];
  }
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) return { title: "Product not found" };
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://icceclassic.shop";
  const url = `${siteUrl}/products/${product.slug}`;
  const price = Number(product.price);
  const compareAt = product.compareAtPrice ? Number(product.compareAtPrice) : null;
  const description =
    product.description?.slice(0, 155) ??
    `Buy ${product.name} at ${product.category.name} — ${formatCurrency(price)} with MoMo, Telecel Cash or card. Delivered across Ghana by ${"Luxebyicce"}.`;
  const image = product.images[0]?.url;
  const absoluteImage = image?.startsWith("http") ? image : image ? `${siteUrl}${image}` : undefined;
  return {
    title: `${product.name} — ${formatCurrency(price)}`,
    description,
    alternates: { canonical: url },
    openGraph: {
      type: "website",
      url,
      title: product.name,
      description,
      images: absoluteImage ? [{ url: absoluteImage, alt: product.name }] : undefined,
    },
    twitter: {
      card: "summary_large_image",
      title: product.name,
      description,
      images: absoluteImage ? [absoluteImage] : undefined,
    },
  };
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) notFound();

  const related = await getRelatedProducts(product.id, product.categoryId);
  const settings = await getBusinessSettings();
  const price = Number(product.price);
  const compareAt = product.compareAtPrice ? Number(product.compareAtPrice) : null;
  const discount = compareAt && compareAt > price ? Math.round((1 - price / compareAt) * 100) : 0;
  const avgRating = product.reviews.length
    ? product.reviews.reduce((s, r) => s + r.rating, 0) / product.reviews.length
    : 0;

  const variants = product.variants.map((v) => ({
    id: v.id,
    name: v.name,
    options: v.options as Record<string, string> | null,
    priceDelta: v.priceDelta ? Number(v.priceDelta) : 0,
    stock: v.stock,
  }));

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Product",
        name: product.name,
        description: product.description ?? `${product.name} by Luxebyicce`,
        sku: product.sku,
        brand: { "@type": "Brand", name: settings.storeName },
        category: product.category.name,
        image: product.images.map((i) => (i.url.startsWith("http") ? i.url : `${process.env.NEXT_PUBLIC_SITE_URL ?? "https://icceclassic.shop"}${i.url}`)),
        offers: {
          "@type": "Offer",
          url: `${process.env.NEXT_PUBLIC_SITE_URL ?? "https://icceclassic.shop"}/products/${product.slug}`,
          priceCurrency: "GHS",
          price,
          availability:
            product.stockQuantity > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
          itemCondition: "https://schema.org/NewCondition",
          seller: { "@type": "Organization", name: settings.storeName },
        },
        ...(avgRating > 0 && {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: avgRating.toFixed(1),
            reviewCount: product.reviews.length,
          },
        }),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: process.env.NEXT_PUBLIC_SITE_URL ?? "https://icceclassic.shop" },
          { "@type": "ListItem", position: 2, name: "Shop", item: `${process.env.NEXT_PUBLIC_SITE_URL ?? "https://icceclassic.shop"}/products` },
          {
            "@type": "ListItem",
            position: 3,
            name: product.category.name,
            item: `${process.env.NEXT_PUBLIC_SITE_URL ?? "https://icceclassic.shop"}/products?category=${product.category.slug}`,
          },
          {
            "@type": "ListItem",
            position: 4,
            name: product.name,
            item: `${process.env.NEXT_PUBLIC_SITE_URL ?? "https://icceclassic.shop"}/products/${product.slug}`,
          },
        ],
      },
    ],
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdScript(jsonLd) }} />
      <nav className="text-[12px] text-muted mb-6">
        <Link href="/" className="hover:text-blush-700">Home</Link>
        <span className="mx-2">/</span>
        <Link href="/products" className="hover:text-blush-700">Shop</Link>
        <span className="mx-2">/</span>
        <Link href={`/products?category=${product.category.slug}`} className="hover:text-blush-700">{product.category.name}</Link>
        <span className="mx-2">/</span>
        <span className="text-ink font-semibold">{product.name}</span>
      </nav>

      <div className="grid lg:grid-cols-2 gap-10">
        {/* Gallery */}
        <ProductGallery images={product.images.map((i) => ({ url: i.url, alt: i.alt }))} name={product.name} />

        {/* Info */}
        <div>
          <p className="text-[11px] font-bold tracking-[0.2em] text-blush-600 uppercase">{product.category.name}</p>
          <h1 className="mt-2 text-3xl sm:text-4xl font-extrabold text-ink">{product.name}</h1>
          {product.reviews.length > 0 && (
            <div className="mt-3 flex items-center gap-2">
              <Stars rating={avgRating} />
              <span className="text-[12px] text-muted">{avgRating.toFixed(1)} ({product.reviews.length} reviews)</span>
            </div>
          )}

          <div className="mt-5 flex items-baseline gap-3">
            <span className="text-3xl font-extrabold text-blush-700">{formatCurrency(price)}</span>
            {compareAt && compareAt > price && (
              <span className="text-lg text-muted line-through">{formatCurrency(compareAt)}</span>
            )}
            {discount > 0 && (
              <span className="bg-gradient-to-r from-blush-600 to-plum-700 text-white text-[11px] font-extrabold px-2.5 py-1 rounded-full shadow-sm">
                −{discount}% OFF
              </span>
            )}
          </div>
          {compareAt && compareAt > price && (
            <div className="mt-2 inline-flex items-center gap-2 bg-green-50 border border-green-200 text-green-700 text-[12px] font-bold px-3.5 py-2 rounded-xl">
              <span>You save {formatCurrency(compareAt - price)}</span>
              <span className="text-green-300">•</span>
              <span>Limited-time sale price</span>
            </div>
          )}
          <p className="mt-1 text-[12px] font-semibold text-muted">
            SKU: {product.sku} · {product.stockQuantity > 0 ? "In stock" : "Out of stock"}
          </p>

          {product.description && (
            <p className="mt-5 text-[14px] text-[#6f5560] leading-relaxed whitespace-pre-line">{product.description}</p>
          )}

          <ProductPurchase
            product={{
              id: product.id,
              slug: product.slug,
              name: product.name,
              price,
              compareAtPrice: compareAt ?? undefined,
              image: product.images[0]?.url,
              stock: product.stockQuantity,
            }}
            variants={variants}
          />

          {/* Share */}
          <div className="mt-6 flex flex-wrap gap-2.5">
            <a
              href={whatsappShareUrl(
                productAdText({
                  name: product.name,
                  price,
                  compareAtPrice: compareAt,
                  slug: product.slug,
                  storeName: settings.storeName,
                })
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 text-[12.5px] font-bold text-white bg-[#25D366] px-5 py-2.5 rounded-full hover:opacity-90 transition"
            >
              <MessageCircle className="w-4 h-4" /> Share on WhatsApp
            </a>
          </div>
        </div>
      </div>

      {/* Reviews */}
      <section className="mt-16">
        <h2 className="text-2xl font-extrabold text-ink mb-6">Customer reviews</h2>
        {product.reviews.length === 0 ? (
          <p className="text-sm text-muted bg-white rounded-2xl border border-blush-100 p-6">No reviews yet — be the first to share your thoughts after purchase.</p>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {product.reviews.map((r) => (
              <div key={r.id} className="bg-white rounded-2xl border border-blush-100 p-5">
                <div className="flex items-center justify-between">
                  <Stars rating={r.rating} />
                  <span className="text-[11px] text-muted">{r.profile.fullName ?? "Customer"}</span>
                </div>
                <p className="mt-3 text-[13px] text-[#5c4350] leading-relaxed">{r.comment}</p>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Related */}
      {related.length > 0 && (
        <section className="mt-16">
          <h2 className="text-2xl font-extrabold text-ink mb-6">You may also like</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
            {related.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        </section>
      )}
    </div>
  );
}

function ProductGallery({ images, name }: { images: { url: string; alt: string | null }[]; name: string }) {
  if (images.length === 0) {
    return (
      <div className="aspect-[4/5] rounded-3xl bg-gradient-to-br from-blush-100 to-blush-200 grid place-items-center text-8xl">
        👗
      </div>
    );
  }
  return (
    <div className="grid grid-cols-4 gap-3">
      <div className="col-span-4 aspect-[4/5] rounded-3xl overflow-hidden bg-blush-100">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={images[0].url} alt={images[0].alt ?? name} className="w-full h-full object-cover" />
      </div>
      {images.slice(1, 5).map((img) => (
        <div key={img.url} className="col-span-1 aspect-square rounded-2xl overflow-hidden bg-blush-100">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={img.url} alt={img.alt ?? name} loading="lazy" className="w-full h-full object-cover" />
        </div>
      ))}
    </div>
  );
}
