import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://icceclassic.shop";

function productAdUrl(slug: string, via = "whatsapp") {
  return `${SITE_URL}/products/${slug}?ref=${via}`;
}

async function checkUrl(url: string) {
  try {
    const res = await fetch(url, { method: "HEAD", redirect: "follow" });
    return res.status;
  } catch (e) {
    return `ERR: ${e instanceof Error ? e.message : String(e)}`;
  }
}

async function main() {
  const products = await prisma.product.findMany({
    where: { status: "ACTIVE" },
    orderBy: { createdAt: "desc" },
    select: {
      name: true,
      slug: true,
      price: true,
      compareAtPrice: true,
      category: { select: { name: true } },
    },
  });

  console.log(`Active products: ${products.length}\n`);
  for (const p of products) {
    const url = productAdUrl(p.slug);
    const status = await checkUrl(url);
    console.log(`${p.name}`);
    console.log(`  slug: ${p.slug}`);
    console.log(`  ad link: ${url}`);
    console.log(`  status: ${status}`);
    console.log(`  price: GH₵${Number(p.price).toLocaleString()}${p.compareAtPrice ? ` (was GH₵${Number(p.compareAtPrice).toLocaleString()})` : ""}`);
    console.log();
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
