import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { getBusinessSettings } from "@/lib/business";
import { formatCurrency } from "@/lib/utils";
import { productAdUrl, productAdText, whatsappShareUrl, siteUrl } from "@/lib/share";
import { CopyButton } from "@/components/copy-button";
import { ExternalLink, Megaphone } from "lucide-react";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin · Marketing" };

export default async function AdminMarketingPage() {
  await requireAdmin();
  const settings = await getBusinessSettings();

  const products = await prisma.product.findMany({
    where: { status: "ACTIVE" },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      slug: true,
      price: true,
      compareAtPrice: true,
      images: { take: 1, orderBy: { position: "asc" }, select: { url: true } },
      category: { select: { name: true } },
    },
  });

  const catalogMessage = `🛍️ *${settings.storeName}* — ${settings.slogan}\n\nShop our full collection:\n${siteUrl()}/products\n\nPay securely with MTN MoMo, Telecel Cash or card. Fast delivery across Ghana.`;

  // Christmas promo broadcast — Black-Friday-style blast built from live products.
  const gh = (n: number) => `GH₵${n.toLocaleString()}`;
  const maxDiscount = products.reduce((max, p) => {
    const price = Number(p.price);
    const was = p.compareAtPrice ? Number(p.compareAtPrice) : 0;
    return was > price ? Math.max(max, Math.round((1 - price / was) * 100)) : max;
  }, 0);
  const christmasMessage = [
    `🎄 *MERRY CHRISTMAS FROM ${settings.storeName.toUpperCase()}!* 🎁`,
    maxDiscount > 0 ? `🔥 Up to ${maxDiscount}% OFF on festive styles.` : `🎁 Special Christmas prices inside.`,
    `🚚 Fast Delivery Across Ghana`,
    `💵 Order Now — MTN MoMo · Telecel Cash · Card`,
    ``,
    ...products.flatMap((p) => {
      const price = Number(p.price);
      const was = p.compareAtPrice ? Number(p.compareAtPrice) : null;
      const deal = was && was > price ? `  ${gh(was)}` : "";
      return [
        `*${p.name}*`,
        `${gh(price)}${deal}`,
        productAdUrl(p.slug, "christmas"),
        ``,
      ];
    }),
    `🛍️ Shop everything: ${siteUrl()}/products`,
    `_${settings.storeName} · ${settings.location}_`,
  ].join("\n");

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div>
          <h2 className="text-xl font-extrabold text-ink flex items-center gap-2">
            <Megaphone className="w-5 h-5 text-blush-600" /> WhatsApp ads
          </h2>
          <p className="text-[12px] text-muted mt-1">
            Share any product link on WhatsApp — it opens a ready-made ad message with photo-ready product details.
          </p>
        </div>
        <CopyButton text={catalogMessage} label="Copy catalog message" />
      </div>

      {/* Christmas promo broadcast */}
      <section className="mb-8 bg-gradient-to-br from-plum-900 to-blush-800 rounded-3xl p-6 sm:p-8 text-white">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h3 className="text-lg font-extrabold flex items-center gap-2">
              <span className="text-2xl">🎄</span> Christmas promo broadcast
            </h3>
            <p className="text-[12.5px] text-white/70 mt-1 max-w-xl">
              Black-Friday-style blast message auto-built from your live products — sale price + old price + ad link for each item.
              Paste it into WhatsApp Status or a broadcast list.
            </p>
          </div>
          <div className="flex gap-2">
            <CopyButton text={christmasMessage} label="Copy promo message" />
            <a
              href={whatsappShareUrl(christmasMessage)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-[12px] font-bold text-white bg-[#25D366] px-4 py-2 rounded-full hover:opacity-90 transition"
            >
              Send via WhatsApp
            </a>
          </div>
        </div>
        <pre className="mt-5 max-h-72 overflow-auto whitespace-pre-wrap text-[12px] leading-relaxed bg-white/10 border border-white/15 rounded-2xl p-4 font-sans">
          {christmasMessage}
        </pre>
      </section>

      <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
        {products.map((p) => {
          const price = Number(p.price);
          const compareAt = p.compareAtPrice ? Number(p.compareAtPrice) : null;
          const adUrl = productAdUrl(p.slug);
          const waText = productAdText({
            name: p.name,
            price,
            compareAtPrice: compareAt,
            slug: p.slug,
            storeName: settings.storeName,
          });
          return (
            <div key={p.id} className="bg-white rounded-2xl border border-blush-100 overflow-hidden flex flex-col">
              <Link href={`/products/${p.slug}`} className="block aspect-[4/3] bg-blush-50 overflow-hidden">
                {p.images[0] ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={p.images[0].url} alt={p.name} className="w-full h-full object-cover hover:scale-105 transition duration-300" />
                ) : (
                  <div className="w-full h-full grid place-items-center text-4xl">👗</div>
                )}
              </Link>
              <div className="p-4 flex flex-col flex-1">
                <p className="text-[10px] font-bold tracking-[0.16em] uppercase text-blush-600">{p.category.name}</p>
                <h3 className="mt-1 font-extrabold text-ink text-[14px] line-clamp-1">{p.name}</h3>
                <p className="text-[13px] font-extrabold text-blush-700 mt-0.5">
                  {formatCurrency(price)}
                  {compareAt && compareAt > price && (
                    <span className="ml-2 text-[11px] font-semibold text-muted line-through">{formatCurrency(compareAt)}</span>
                  )}
                </p>
                <p className="mt-2 text-[10.5px] text-muted font-mono break-all bg-blush-50 rounded-lg px-2.5 py-1.5">{adUrl}</p>
                <div className="mt-auto pt-3 flex flex-wrap gap-2">
                  <CopyButton text={adUrl} label="Copy ad link" />
                  <a
                    href={whatsappShareUrl(waText)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-[12px] font-bold text-white bg-[#25D366] px-3.5 py-2 rounded-full hover:opacity-90 transition"
                  >
                    Share on WhatsApp
                  </a>
                  <Link
                    href={`/products/${p.slug}`}
                    className="inline-flex items-center gap-1 text-[12px] font-bold text-muted hover:text-blush-700 px-1"
                  >
                    View <ExternalLink className="w-3 h-3" />
                  </Link>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
