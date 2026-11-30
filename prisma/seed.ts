import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  // Business settings
  const settings: Record<string, string> = {
    storeName: "Luxebyicce",
    slogan: "LOOK GOOD. FEEL CONFIDENT. CARRY CLASS.",
    tagline: "Elegance. Style. Quality.",
    location: "Kumasi, Ghana",
    currency: "GHS",
    whatsappPrimary: "233247559387",
    whatsappSecondary: "233598028565",
    email: "hello@luxebyicce.com",
    deliveryFeeGhs: "15",
    freeDeliveryThresholdGhs: "500",
    announcement: "A little luxury for every day · Kumasi, Ghana",
  };
  for (const [key, value] of Object.entries(settings)) {
    await prisma.setting.upsert({ where: { key }, create: { key, value }, update: { value } });
  }

  // Categories
  const categories = [
    { name: "Handbags", slug: "handbags", position: 1 },
    { name: "Shoes", slug: "shoes", position: 2 },
    { name: "Slippers", slug: "slippers", position: 3 },
    { name: "Accessories", slug: "accessories", position: 4 },
    { name: "New Arrivals", slug: "new-arrivals", position: 5 },
    { name: "Special Offers", slug: "special-offers", position: 6 },
  ];
  for (const c of categories) {
    await prisma.category.upsert({ where: { slug: c.slug }, create: c, update: c });
  }
  const cat = Object.fromEntries(
    (await prisma.category.findMany()).map((c) => [c.slug, c.id])
  );

  // Sample products — point imageUrl at files in /public/images
  const sampleImages = [
    "/images/WhatsApp Image 2026-11-28 at 10.18.11 AM.jpeg",
    "/images/WhatsApp Image 2026-11-28 at 10.18.15 AM (2).jpeg",
    "/images/WhatsApp Image 2026-11-28 at 10.18.20 AM (1).jpeg",
    "/images/WhatsApp Image 2026-11-28 at 10.18.23 AM (2).jpeg",
  ];

  const products = [
    { name: "Signature Leather Handbag", slug: "signature-leather-handbag", sku: "LB-BAG-001", category: "handbags", price: 450, compareAt: 600, stock: 12, featured: true, isNew: false, desc: "A timeless piece crafted for the modern woman. Spacious interior, premium finish." },
    { name: "Everyday Tote Bag", slug: "everyday-tote-bag", sku: "LB-BAG-002", category: "handbags", price: 280, compareAt: null, stock: 20, featured: true, isNew: false, desc: "An easy-to-style everyday favourite for work and outings." },
    { name: "Elegant Heels", slug: "elegant-heels", sku: "LB-SHOE-001", category: "shoes", price: 350, compareAt: 420, stock: 8, featured: true, isNew: true, desc: "Step out with confidence and style." },
    { name: "Classic Pumps", slug: "classic-pumps", sku: "LB-SHOE-002", category: "shoes", price: 320, compareAt: null, stock: 15, featured: false, isNew: false, desc: "Comfort meets elegance for every occasion." },
    { name: "Cozy Slippers", slug: "cozy-slippers", sku: "LB-SLI-001", category: "slippers", price: 120, compareAt: 150, stock: 30, featured: false, isNew: false, desc: "Soft, comfortable and effortlessly stylish." },
    { name: "Fur-Lined Slippers", slug: "fur-lined-slippers", sku: "LB-SLI-002", category: "slippers", price: 180, compareAt: null, stock: 18, featured: true, isNew: true, desc: "Warmth and luxury for your feet." },
    { name: "Pearl Necklace Set", slug: "pearl-necklace-set", sku: "LB-ACC-001", category: "accessories", price: 200, compareAt: null, stock: 25, featured: false, isNew: true, desc: "The little details that complete the look." },
    { name: "Silk Scarf", slug: "silk-scarf", sku: "LB-ACC-002", category: "accessories", price: 90, compareAt: 120, stock: 40, featured: false, isNew: false, desc: "Versatile elegance for hair or bag." },
  ];

  for (const [i, p] of products.entries()) {
    const imageUrl = sampleImages[i % sampleImages.length];
    const existing = await prisma.product.findUnique({ where: { slug: p.slug } });
    const data = {
      name: p.name,
      slug: p.slug,
      sku: p.sku,
      description: p.desc,
      categoryId: cat[p.category]!,
      price: p.price,
      compareAtPrice: p.compareAt,
      stockQuantity: p.stock,
      status: "ACTIVE" as const,
      isFeatured: p.featured,
      isNewArrival: p.isNew,
    };
    const product = existing
      ? await prisma.product.update({ where: { id: existing.id }, data })
      : await prisma.product.create({ data });

    const imgCount = await prisma.productImage.count({ where: { productId: product.id } });
    if (imgCount === 0) {
      await prisma.productImage.create({ data: { productId: product.id, url: imageUrl, position: 0 } });
    }
  }

  // Admin user — phone from env, defaults to a placeholder. Log in via OTP like customers.
  const adminPhone = (process.env.SEED_ADMIN_PHONE ?? "233200000000").replace(/\D/g, "");
  const normalized = adminPhone.startsWith("0") ? `233${adminPhone.slice(1)}` : adminPhone;
  const admin = await prisma.profile.upsert({
    where: { phone: normalized },
    create: { phone: normalized, fullName: "Store Admin", roles: { create: [{ role: "SUPER_ADMIN" }, { role: "STORE_ADMIN" }] } },
    update: {},
  });
  await prisma.profileRole.upsert({
    where: { profileId_role: { profileId: admin.id, role: "SUPER_ADMIN" } },
    create: { profileId: admin.id, role: "SUPER_ADMIN" },
    update: {},
  });
  await prisma.profileRole.upsert({
    where: { profileId_role: { profileId: admin.id, role: "STORE_ADMIN" } },
    create: { profileId: admin.id, role: "STORE_ADMIN" },
    update: {},
  });

  console.log(`Seed complete. Admin phone: ${normalized} (log in via WhatsApp OTP).`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
