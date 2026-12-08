import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();
async function main() {
  const products = await prisma.product.findMany({
    where: { status: "ACTIVE" },
    select: {
      name: true,
      slug: true,
      stockQuantity: true,
      variants: { select: { name: true, stock: true, isActive: true } },
    },
    orderBy: { createdAt: "desc" },
  });
  for (const p of products) {
    const totalVariantStock = p.variants.reduce((s, v) => s + v.stock, 0);
    console.log(`${p.name} | stockQuantity=${p.stockQuantity} | variants=${p.variants.length} | variantStockSum=${totalVariantStock}`);
    if (p.variants.length > 0) {
      console.log(`  variants: ${p.variants.map((v) => `${v.name}:${v.stock}${v.isActive ? "" : "(inactive)"}`).join(", ")}`);
    }
  }
}
main().finally(() => prisma.$disconnect());
