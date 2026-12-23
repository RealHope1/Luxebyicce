import { unstable_cache } from "next/cache";
import { prisma } from "@/lib/prisma";

export interface BusinessSettings {
  storeName: string;
  slogan: string;
  tagline: string;
  location: string;
  currency: string;
  whatsappPrimary: string;
  whatsappSecondary: string;
  email: string;
  instagramUrl: string;
  tiktokUrl: string;
  facebookUrl: string;
  googleBusinessUrl: string;
  deliveryFeeGhs: number;
  freeDeliveryThresholdGhs: number | null;
  announcement: string;
}

const DEFAULTS: BusinessSettings = {
  storeName: "Luxebyicce",
  slogan: "LOOK GOOD. FEEL CONFIDENT. CARRY CLASS.",
  tagline: "Elegance. Style. Quality.",
  location: "Kumasi, Ghana",
  currency: "GHS",
  whatsappPrimary: "233247559387",
  whatsappSecondary: "233598028565",
  email: "hello@luxebyicce.com",
  instagramUrl: "https://www.instagram.com/luxebyicce/",
  tiktokUrl: "https://www.tiktok.com/@luxebyicce",
  facebookUrl: "https://www.facebook.com/luxebyicce",
  googleBusinessUrl: "",
  deliveryFeeGhs: 40,
  freeDeliveryThresholdGhs: null,
  announcement: "A little luxury for every day · Kumasi, Ghana",
};

async function fetchBusinessSettings(): Promise<BusinessSettings> {
  try {
    const rows = await prisma.setting.findMany();
    const map = Object.fromEntries(rows.map((r) => [r.key, r.value]));
    return {
      storeName: map.storeName ?? DEFAULTS.storeName,
      slogan: map.slogan ?? DEFAULTS.slogan,
      tagline: map.tagline ?? DEFAULTS.tagline,
      location: map.location ?? DEFAULTS.location,
      currency: map.currency ?? DEFAULTS.currency,
      whatsappPrimary: map.whatsappPrimary ?? DEFAULTS.whatsappPrimary,
      whatsappSecondary: map.whatsappSecondary ?? DEFAULTS.whatsappSecondary,
      email: map.email ?? DEFAULTS.email,
      instagramUrl: map.instagramUrl ?? DEFAULTS.instagramUrl,
      tiktokUrl: map.tiktokUrl ?? DEFAULTS.tiktokUrl,
      facebookUrl: map.facebookUrl ?? DEFAULTS.facebookUrl,
      googleBusinessUrl: map.googleBusinessUrl ?? DEFAULTS.googleBusinessUrl,
      deliveryFeeGhs: map.deliveryFeeGhs ? Number(map.deliveryFeeGhs) : DEFAULTS.deliveryFeeGhs,
      freeDeliveryThresholdGhs:
        map.freeDeliveryThresholdGhs === "" || map.freeDeliveryThresholdGhs == null
          ? DEFAULTS.freeDeliveryThresholdGhs
          : Number(map.freeDeliveryThresholdGhs),
      announcement: map.announcement ?? DEFAULTS.announcement,
    };
  } catch {
    return DEFAULTS;
  }
}

export function whatsappLink(phone: string, message?: string): string {
  const base = `https://wa.me/${phone.replace(/\D/g, "")}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}

export const getBusinessSettings = unstable_cache(fetchBusinessSettings, ["business-settings"], { revalidate: 300, tags: ["business-settings"] });
