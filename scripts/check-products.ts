import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const products = await prisma.product.findMany({
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      slug: true,
      sku: true,
      status: true,
      price: true,
      compareAtPrice: true,
      stockQuantity: true,
      createdAt: true,
      updatedAt: true,
      images: { take: 1, orderBy: { position: "asc" }, select: { url: true } },
      category: { select: { name: true, slug: true } },
    },
  });

  console.log(`Total products: ${products.length}`);
  for (const p of products) {
    console.log("---");
    console.log(`name: ${p.name}`);
    console.log(`slug: ${p.slug}`);
    console.log(`status: ${p.status}`);
    console.log(`sku: ${p.sku}`);
    console.log(`price: ${p.price} compareAt: ${p.compareAtPrice ?? "-"}`);
    console.log(`stock: ${p.stockQuantity}`);
    console.log(`category: ${p.category?.name} (${p.category?.slug})`);
    console.log(`image: ${p.images[0]?.url ?? "NONE"}`);
    console.log(`created: ${p.createdAt.toISOString()} updated: ${p.updatedAt.toISOString()}`);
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
