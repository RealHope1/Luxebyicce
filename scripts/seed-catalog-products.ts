import { PrismaClient } from "@prisma/client";
import fs from "node:fs";
import path from "node:path";

const prisma = new PrismaClient();
const PUBLIC_DIR = path.join(process.cwd(), "public");

const IMG_EXT = new Set([".jpeg", ".jpg", ".png", ".webp"]);

// folder -> category slug, price, sku prefix, name pools
const GROUPS: {
  dir: string;
  categorySlug: string;
  price: number;
  skuPrefix: string;
  colors: string[];
  styles: string[];
  descriptions: string[];
}[] = [
  {
    dir: "bag",
    categorySlug: "handbags",
    price: 320,
    skuPrefix: "HB-LX",
    colors: ["Noir", "Ivory", "Blush", "Onyx", "Pearl", "Champagne", "Espresso", "Midnight", "Rose", "Scarlet"],
    styles: [
      "Leather Top-Handle Handbag",
      "Quilted Shoulder Bag",
      "Structured Satchel",
      "Mini Crossbody Bag",
      "Everyday Tote",
      "Box Clutch Bag",
      "Satchel Handbag",
      "Shoulder Hobo Bag",
    ],
    descriptions: [
      "A modern classic from the Luxebyicce atelier — structured lines, premium materials and a silhouette that transitions effortlessly from day to evening.",
      "Crafted in Kumasi with attention to detail: clean edges, rich texture and a finish that flatters every outfit.",
      "Quiet luxury you can carry anywhere. Generous interior, comfortable straps and a design that never goes out of style.",
    ],
  },
  {
    dir: "in",
    categorySlug: "handbags",
    price: 320,
    skuPrefix: "HB-LX",
    colors: ["Noir", "Ivory", "Blush", "Onyx", "Pearl", "Champagne", "Espresso", "Midnight", "Rose", "Scarlet"],
    styles: [
      "Leather Top-Handle Handbag",
      "Quilted Shoulder Bag",
      "Structured Satchel",
      "Mini Crossbody Bag",
      "Everyday Tote",
      "Box Clutch Bag",
      "Satchel Handbag",
      "Shoulder Hobo Bag",
    ],
    descriptions: [
      "A modern classic from the Luxebyicce atelier — structured lines, premium materials and a silhouette that transitions effortlessly from day to evening.",
      "Crafted in Kumasi with attention to detail: clean edges, rich texture and a finish that flatters every outfit.",
      "Quiet luxury you can carry anywhere. Generous interior, comfortable straps and a design that never goes out of style.",
    ],
  },
  {
    dir: "heel",
    categorySlug: "heels",
    price: 310,
    skuPrefix: "SH-LX",
    colors: ["Noir", "Ruby", "Nude", "Ivory", "Burgundy", "Gold", "Onyx", "Blush", "Crimson", "Taupe"],
    styles: [
      "Stiletto Heel",
      "Classic Pump",
      "Block-Heel Sandal",
      "Ankle-Strap Heel",
      "Kitten-Heel Pump",
      "Platform Heel",
      "Slingback Heel",
      "Court Heel",
    ],
    descriptions: [
      "Sculptural elegance for the modern woman — a refined heel with a comfortable profile, designed to elevate every step.",
      "A timeless silhouette with a contemporary twist. Pair it with everything from denim to evening wear.",
      "Confidence in every stride. Thoughtfully crafted for all-day wear without compromising on style.",
    ],
  },
  {
    dir: "new",
    categorySlug: "heels",
    price: 310,
    skuPrefix: "SH-LX",
    colors: ["Noir", "Ruby", "Nude", "Ivory", "Burgundy", "Gold", "Onyx", "Blush", "Crimson", "Taupe"],
    styles: [
      "Stiletto Heel",
      "Classic Pump",
      "Block-Heel Sandal",
      "Ankle-Strap Heel",
      "Kitten-Heel Pump",
      "Platform Heel",
      "Slingback Heel",
      "Court Heel",
    ],
    descriptions: [
      "Sculptural elegance for the modern woman — a refined heel with a comfortable profile, designed to elevate every step.",
      "A timeless silhouette with a contemporary twist. Pair it with everything from denim to evening wear.",
      "Confidence in every stride. Thoughtfully crafted for all-day wear without compromising on style.",
    ],
  },
  {
    dir: "slipper",
    categorySlug: "slippers",
    price: 260,
    skuPrefix: "SL-LX",
    colors: ["Noir", "Blush", "Ivory", "Grey", "Burgundy"],
    styles: [
      "Plush Fur-Lined Slipper",
      "Memory-Foam House Slipper",
      "Velvet Slide",
      "Cable-Knit Slipper",
      "Faux-Fur Mule",
      "Cozy Fleece Slipper",
      "Wool House Slipper",
    ],
    descriptions: [
      "Cloud-soft comfort with a touch of luxury — perfect for home, errands and everything in between.",
      "Wrap your feet in warmth. A plush, supportive sole designed for slow mornings and lazy evenings.",
      "Everyday indulgence. Soft to the touch, sturdy underfoot, and effortlessly elegant.",
    ],
  },
];

function slugify(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

function imageFiles(dir: string): string[] {
  const abs = path.join(PUBLIC_DIR, "images", dir);
  if (!fs.existsSync(abs)) return [];
  return fs
    .readdirSync(abs)
    .filter((f) => IMG_EXT.has(path.extname(f).toLowerCase()))
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
}

async function main() {
  const categories = await prisma.category.findMany({ select: { id: true, slug: true } });
  const catId = new Map(categories.map((c) => [c.slug, c.id]));

  const existingImages = new Set(
    (await prisma.productImage.findMany({ select: { url: true } })).map((i) => i.url)
  );
  const existingSlugs = new Set(
    (await prisma.product.findMany({ select: { slug: true } })).map((p) => p.slug)
  );
  const usedSkus = new Set(
    (await prisma.product.findMany({ select: { sku: true } })).map((p) => p.sku)
  );

  // counters shared across groups that share a category
  const seqByCategory = new Map<string, number>();
  const groupsByCategory = new Map<string, typeof GROUPS>();
  for (const g of GROUPS) {
    if (!groupsByCategory.has(g.categorySlug)) groupsByCategory.set(g.categorySlug, []);
    groupsByCategory.get(g.categorySlug)!.push(g);
  }

  let created = 0;
  let skippedImage = 0;
  const skippedDup = 0;

  for (const group of GROUPS) {
    const categoryId = catId.get(group.categorySlug);
    if (!categoryId) {
      console.log(`!! category missing: ${group.categorySlug}`);
      continue;
    }
    const files = imageFiles(group.dir);
    console.log(`${group.dir}/ -> ${group.categorySlug} @ GH₵${group.price}: ${files.length} images`);

    for (const file of files) {
      const publicPath = `/images/${group.dir}/${encodeURI(file)}`;
      if (existingImages.has(publicPath) || existingImages.has(`/images/${group.dir}/${file}`)) {
        skippedImage++;
        continue;
      }

      const seq = (seqByCategory.get(group.categorySlug) ?? 0) + 1;
      seqByCategory.set(group.categorySlug, seq);

      const color = group.colors[(seq - 1) % group.colors.length];
      const style = group.styles[(seq - 1) % group.styles.length];
      const name = `${color} ${style} No. ${String(seq).padStart(2, "0")}`;
      let slug = slugify(name);
      let n = 2;
      while (existingSlugs.has(slug)) {
        slug = `${slugify(name)}-${n++}`;
      }

      let sku = `${group.skuPrefix}-${String(seq).padStart(3, "0")}`;
      let skuN = 2;
      while (usedSkus.has(sku)) sku = `${group.skuPrefix}-${String(seq).padStart(3, "0")}-${skuN++}`;

      const description = group.descriptions[(seq - 1) % group.descriptions.length];

      const product = await prisma.product.create({
        data: {
          name,
          slug,
          sku,
          description,
          categoryId,
          price: group.price,
          status: "ACTIVE",
          isFeatured: true,
          isNewArrival: true,
          stockQuantity: 10,
          images: { create: [{ url: publicPath, alt: name, position: 0 }] },
        },
      });

      existingSlugs.add(slug);
      usedSkus.add(sku);
      existingImages.add(publicPath);
      created++;
      if (created % 25 === 0) console.log(`  ...created ${created}`);
    }
  }

  console.log(`\nDone. created=${created} skippedExistingImage=${skippedImage} skippedDup=${skippedDup}`);
  const total = await prisma.product.count({ where: { status: "ACTIVE" } });
  console.log(`Active products now: ${total}`);
  await prisma.$disconnect();
}

main().catch(async (e) => {
  console.error(e);
  await prisma.$disconnect();
  process.exit(1);
});
