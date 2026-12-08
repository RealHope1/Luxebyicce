import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://icceclassic.shop";

function productAdUrl(slug: string, via = "whatsapp") {
  return `${SITE_URL}/products/${slug}?ref=${via}`;
}

function productAdText(p: {
  name: string;
  price: number;
  compareAtPrice?: number | null;
  slug: string;
  storeName?: string;
}) {
  const store = p.storeName ?? "Luxebyicce";
  const price = `GH₵${p.price.toLocaleString()}`;
  const was = p.compareAtPrice && p.compareAtPrice > p.price
    ? ` (was GH₵${p.compareAtPrice.toLocaleString()})`
    : "";
  return `🛍️ *${p.name}* — ${price}${was}\n\nShop now: ${productAdUrl(p.slug)}\n\n_${store} · Order online, pay with MoMo or card_`;
}

async function main() {
  const settingsRows = await prisma.setting.findMany();
  const map = Object.fromEntries(settingsRows.map((r) => [r.key, r.value]));
  const storeName = map.storeName ?? "Luxebyicce";
  const slogan = map.slogan ?? "LOOK GOOD. FEEL CONFIDENT. CARRY CLASS.";
  const location = map.location ?? "Kumasi, Ghana";

  const products = await prisma.product.findMany({
    where: { status: "ACTIVE" },
    orderBy: { createdAt: "desc" },
    select: {
      name: true,
      slug: true,
      price: true,
      compareAtPrice: true,
    },
  });

  const gh = (n: number) => `GH₵${n.toLocaleString()}`;
  const maxDiscount = products.reduce((max, p) => {
    const price = Number(p.price);
    const was = p.compareAtPrice ? Number(p.compareAtPrice) : 0;
    return was > price ? Math.max(max, Math.round((1 - price / was) * 100)) : max;
  }, 0);

  const christmasMessage = [
    `🎄 *MERRY CHRISTMAS FROM ${storeName.toUpperCase()}!* 🎁`,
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
    `🛍️ Shop everything: ${SITE_URL}/products`,
    `_${storeName} · ${location}_`,
  ].join("\n");

  const catalogMessage = `🛍️ *${storeName}* — ${slogan}\n\nShop our full collection:\n${SITE_URL}/products\n\nPay securely with MTN MoMo, Telecel Cash or card. Fast delivery across Ghana.`;

  console.log("=== CATALOG MESSAGE ===\n");
  console.log(catalogMessage);
  console.log("\n=== CHRISTMAS PROMO BROADCAST ===\n");
  console.log(christmasMessage);
  console.log("\n=== INDIVIDUAL PRODUCT AD LINKS ===\n");
  for (const p of products) {
    console.log(`${p.name}`);
    console.log(`  ${productAdUrl(p.slug)}`);
    console.log(`  ${productAdText({ ...p, price: Number(p.price), compareAtPrice: p.compareAtPrice ? Number(p.compareAtPrice) : null, storeName })}`);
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
