import { prisma } from "@/lib/prisma";
import { siteUrl } from "@/lib/share";
import { getBusinessSettings } from "@/lib/business";
import { env } from "@/lib/env";
import type { Category, Product, Prisma } from "@prisma/client";

export interface AdProduct {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  price: number;
  compareAtPrice: number | null;
  discountPct: number;
  imageUrl: string | null;
  url: string;
  category: string;
  isNewArrival: boolean;
  stockQuantity: number;
}

export type ProductWithAdImage = Product & {
  images: { url: string; alt: string | null; position: number }[];
  category: Category;
};

export interface ProductFilter {
  productIds?: string[];
  categorySlug?: string;
  promoOnly?: boolean; // has compareAtPrice > price
  newArrivalsOnly?: boolean;
  inStockOnly?: boolean; // default true — never advertise out-of-stock items
  search?: string;
}

const PRODUCT_INCLUDE = {
  images: { orderBy: { position: "asc" as const } },
  category: true,
} satisfies Prisma.ProductInclude;

export async function getAdProducts(filter: ProductFilter = {}): Promise<AdProduct[]> {
  const where: Prisma.ProductWhereInput = {
    status: "ACTIVE",
    ...(filter.productIds?.length ? { id: { in: filter.productIds } } : {}),
    ...(filter.categorySlug ? { category: { slug: filter.categorySlug } } : {}),
    ...(filter.newArrivalsOnly ? { isNewArrival: true } : {}),
    ...(filter.search
      ? {
          OR: [
            { name: { contains: filter.search, mode: "insensitive" as const } },
            { description: { contains: filter.search, mode: "insensitive" as const } },
          ],
        }
      : {}),
    ...(filter.inStockOnly !== false ? { stockQuantity: { gt: 0 } } : {}),
    ...(filter.promoOnly
      ? { compareAtPrice: { not: null } }
      : {}),
  };

  // promoOnly also needs compareAt > price — Prisma can't compare columns,
  // so filter in memory after fetch.
  const rows = (await prisma.product.findMany({
    where,
    include: PRODUCT_INCLUDE,
    orderBy: { createdAt: "desc" },
  })) as ProductWithAdImage[];

  return rows
    .map(toAdProduct)
    .filter((p) => {
      if (filter.promoOnly && !(p.compareAtPrice && p.compareAtPrice > p.price)) return false;
      return true;
    });
}

export function toAdProduct(p: ProductWithAdImage): AdProduct {
  const price = Number(p.price);
  const compareAt = p.compareAtPrice ? Number(p.compareAtPrice) : null;
  const discountPct =
    compareAt && compareAt > price ? Math.round((1 - price / compareAt) * 100) : 0;
  return {
    id: p.id,
    name: p.name,
    slug: p.slug,
    description: p.description,
    price,
    compareAtPrice: compareAt,
    discountPct,
    imageUrl: p.images[0]?.url ?? null,
    url: `${siteUrl()}/products/${p.slug}?ref=whatsapp`,
    category: p.category.name,
    isNewArrival: p.isNewArrival,
    stockQuantity: p.stockQuantity,
  };
}

const gh = (n: number) => `GH₵${n.toLocaleString()}`;

// --- Promotional copy generation -------------------------------------------
// Deterministic template rotation by default; OpenAI is used when
// OPENAI_API_KEY is configured. Templates guarantee variety without an API.

const HEADLINES = [
  "🔥 DEAL ALERT!",
  "✨ TREAT YOURSELF!",
  "🛍️ MUST-HAVE PICK!",
  "💃 LOOK GOOD. FEEL CONFIDENT.",
  "🎁 PERFECT GIFT IDEA!",
  "⭐ CUSTOMER FAVOURITE!",
  "👗 NEW STYLE JUST DROPPED!",
  "💖 ELEVATE YOUR WARDROBE!",
];

const OPENERS = [
  "Your next favourite {category} is waiting for you!",
  "Upgrade your look with this stunning {category}.",
  "Love at first sight — meet the {name}.",
  "This {category} is flying off our shelves!",
  "A little luxury for every day starts here.",
  "Styled for her, loved by everyone.",
];

const CLOSERS = [
  "🛍️ Tap SHOP NOW to grab yours — pay with MoMo or card.",
  "⚡ Order today for fast delivery across Ghana!",
  "🎄 Limited promo pricing — shop before it's gone!",
  "💵 Secure checkout · MTN MoMo · Telecel Cash · Card",
];

function pick<T>(arr: T[], seed: number): T {
  return arr[Math.abs(seed) % arr.length];
}

export function generateAdCopy(product: AdProduct, seed = 0, storeName = "Luxebyicce"): string {
  const headline = pick(HEADLINES, seed);
  const opener = pick(OPENERS, seed + 3).replaceAll("{category}", product.category.toLowerCase()).replaceAll("{name}", product.name);
  const closer = pick(CLOSERS, seed + 7);

  const priceLine = product.compareAtPrice && product.compareAtPrice > product.price
    ? `Was ~${gh(product.compareAtPrice)}~  →  *${gh(product.price)}*  (${product.discountPct}% OFF)`
    : `*${gh(product.price)}*`;

  const desc = product.description
    ? product.description.split(/[.!?\n]/)[0]?.trim().slice(0, 90)
    : "";

  return [
    `${headline}`,
    `*${product.name}*`,
    ``,
    `${opener}`,
    desc ? `_${desc}_` : "",
    ``,
    priceLine,
    ``,
    closer,
    `_${storeName} · ${product.category} · In stock_`,
  ]
    .filter((l) => l !== "")
    .join("\n");
}

// Optional AI copy — only used when OPENAI_API_KEY is configured.
export async function generateAdCopyAI(product: AdProduct, storeName: string): Promise<string | null> {
  if (!env.OPENAI_API_KEY) return null;
  try {
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.OPENAI_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: env.OPENAI_MODEL,
        temperature: 0.9,
        max_tokens: 220,
        messages: [
          {
            role: "system",
            content:
              "You write short, punchy WhatsApp promo messages for a Ghanaian fashion store. " +
              "Use WhatsApp formatting (*bold*, ~strikethrough~). Max 600 characters. " +
              "End with a clear SHOP NOW call to action. No hashtags, no links.",
          },
          {
            role: "user",
            content: `Write a promo message for: ${product.name} (${product.category}). Price GH₵${product.price}${product.compareAtPrice ? `, was GH₵${product.compareAtPrice} (${product.discountPct}% off)` : ""}. ${product.description ?? ""}. Store: ${storeName}.`,
          },
        ],
      }),
    });
    if (!res.ok) return null;
    const json = await res.json();
    const text = json?.choices?.[0]?.message?.content?.trim();
    return typeof text === "string" && text.length > 20 ? text.slice(0, 900) : null;
  } catch {
    return null;
  }
}

export async function buildCampaignIntro(headline?: string | null): Promise<string> {
  const settings = await getBusinessSettings();
  const custom = headline?.trim();
  if (custom) {
    return `${custom}\n\n${settings.slogan}\n\nPay securely with MTN MoMo, Telecel Cash or card. Fast delivery across Ghana.`;
  }
  return [
    `🔥 *${settings.storeName.toUpperCase()} DEALS ARE LIVE!* 🔥`,
    ``,
    `${settings.slogan}`,
    ``,
    `👜 Beautiful styles. Amazing prices.`,
    `🚚 Delivery available across Ghana.`,
    `💳 Secure online payment — MTN MoMo · Telecel Cash · Card.`,
    ``,
    `🛍️ Shop your favourite products below — tap SHOP NOW on each card!`,
    ``,
    `_${settings.storeName} · ${settings.location}_`,
  ].join("\n");
}
