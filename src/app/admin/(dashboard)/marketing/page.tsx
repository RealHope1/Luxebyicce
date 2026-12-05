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
