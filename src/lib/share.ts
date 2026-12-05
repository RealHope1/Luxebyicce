export function siteUrl(): string {
  return process.env.NEXT_PUBLIC_SITE_URL ?? "https://icceclassic.shop";
}

export function productPath(slug: string): string {
  return `/products/${slug}`;
}

/** Trackable ad link for sharing a product (e.g. on WhatsApp/status). */
export function productAdUrl(slug: string, via = "whatsapp"): string {
  return `${siteUrl()}${productPath(slug)}?ref=${via}`;
}

export function whatsappShareUrl(text: string): string {
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

export function productAdText(p: {
  name: string;
  price: number;
  compareAtPrice?: number | null;
  slug: string;
  storeName?: string;
}): string {
  const store = p.storeName ?? "Luxebyicce";
  const price = `GH₵${p.price.toLocaleString()}`;
  const was = p.compareAtPrice && p.compareAtPrice > p.price
    ? ` (was GH₵${p.compareAtPrice.toLocaleString()})`
    : "";
  return `🛍️ *${p.name}* — ${price}${was}\n\nShop now: ${productAdUrl(p.slug)}\n\n_${store} · Order online, pay with MoMo or card_`;
}
