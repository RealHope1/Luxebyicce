import { prisma } from "@/lib/prisma";

export const revalidate = 3600;

function xmlEscape(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function absUrl(url: string, base: string): string {
  if (!url) return "";
  if (url.startsWith("http")) return url;
  return `${base}${url.startsWith("/") ? "" : "/"}${url}`;
}

function money(v: unknown): string {
  const n = Number(v);
  return Number.isFinite(n) ? n.toFixed(2) : "0.00";
}

export async function GET() {
  const base = process.env.NEXT_PUBLIC_SITE_URL ?? "https://icceclassic.shop";

  let products: Awaited<ReturnType<typeof fetchProducts>> = [];
  try {
    products = await fetchProducts();
  } catch (e) {
    console.error("Merchant feed query failed", e);
  }

  const items = products
    .map((p) => {
      const price = Number(p.price);
      const compareAt = p.compareAtPrice ? Number(p.compareAtPrice) : null;
      const onSale = compareAt != null && compareAt > price;
      const image = p.images[0]?.url ? absUrl(p.images[0].url, base) : "";
      const link = `${base}/products/${p.slug}`;
      const description =
        (p.description ?? `${p.name} — shop ${p.category?.name ?? "fashion"} online at Luxebyicce, Ghana.`)
          .replace(/\s+/g, " ")
          .trim()
          .slice(0, 5000);

      return `    <item>
      <g:id>${xmlEscape(p.sku || p.id)}</g:id>
      <g:title>${xmlEscape(p.name.trim().replace(/\s+/g, " "))}</g:title>
      <g:description>${xmlEscape(description)}</g:description>
      <g:link>${xmlEscape(link)}</g:link>
      <g:image_link>${xmlEscape(image)}</g:image_link>
      <g:price>${money(onSale ? compareAt : price)} GHS</g:price>${onSale ? `\n      <g:sale_price>${money(price)} GHS</g:sale_price>` : ""}
      <g:availability>${p.stockQuantity > 0 ? "in_stock" : "out_of_stock"}</g:availability>
      <g:condition>new</g:condition>
      <g:brand>${xmlEscape("Luxebyicce")}</g:brand>
      <g:product_type>${xmlEscape(p.category?.name ?? "Fashion")}</g:product_type>
      <g:identifier_exists>false</g:identifier_exists>
      <g:shipping>
        <g:country>GH</g:country>
        <g:service>Standard delivery</g:service>
        <g:price>40.00 GHS</g:price>
      </g:shipping>
    </item>`;
    })
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">
  <channel>
    <title>Luxebyicce Product Feed</title>
    <link>${base}</link>
    <description>Luxury fashion products — handbags, heels and slippers from Kumasi, Ghana.</description>
${items}
  </channel>
</rss>`;

  return new Response(xml, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=3600",
    },
  });
}

async function fetchProducts() {
  return prisma.product.findMany({
    where: { status: "ACTIVE" },
    include: {
      images: { take: 1, orderBy: { position: "asc" } },
      category: { select: { name: true } },
    },
    orderBy: { createdAt: "desc" },
  });
}
