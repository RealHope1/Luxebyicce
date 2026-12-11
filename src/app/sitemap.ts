import type { MetadataRoute } from "next";
import { unstable_cache } from "next/cache";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const getSitemapProducts = unstable_cache(
  () =>
    prisma.product.findMany({
      where: { status: "ACTIVE" },
      select: {
        slug: true,
        updatedAt: true,
        images: { select: { url: true }, orderBy: { position: "asc" }, take: 1 },
      },
    }),
  ["sitemap-products"],
  { revalidate: 300, tags: ["products"] }
);

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = process.env.NEXT_PUBLIC_SITE_URL ?? "https://icceclassic.shop";
  const staticRoutes = ["", "/products", "/cart", "/checkout", "/track-order", "/auth/login"].map((p) => ({
    url: `${base}${p}`,
    lastModified: new Date(),
    changeFrequency: "daily" as const,
    priority: p === "" ? 1 : 0.7,
  }));

  let products: Awaited<ReturnType<typeof getSitemapProducts>> = [];
  try {
    products = await getSitemapProducts();
  } catch {}
  return [
    ...staticRoutes,
    ...products.map((p) => ({
      url: `${base}/products/${p.slug}`,
      lastModified: p.updatedAt,
      changeFrequency: "weekly" as const,
      priority: 0.8,
      images: p.images[0]?.url
        ? [p.images[0].url.startsWith("http") ? p.images[0].url : `${base}${p.images[0].url}`]
        : undefined,
    })),
  ];
}
