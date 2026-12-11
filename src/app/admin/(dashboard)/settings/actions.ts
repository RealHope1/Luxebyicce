"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireAdmin, logAudit, hasRole } from "@/lib/auth";
import { z } from "zod";

const settingsSchema = z.object({
  storeName: z.string().min(1).max(80),
  slogan: z.string().max(160),
  tagline: z.string().max(160),
  location: z.string().max(120),
  currency: z.string().length(3),
  whatsappPrimary: z.string().min(9).max(20),
  whatsappSecondary: z.string().max(20).optional().or(z.literal("")),
  email: z.string().email().optional().or(z.literal("")),
  instagramUrl: z.string().url().optional().or(z.literal("")),
  tiktokUrl: z.string().url().optional().or(z.literal("")),
  facebookUrl: z.string().url().optional().or(z.literal("")),
  googleBusinessUrl: z.string().url().optional().or(z.literal("")),
  deliveryFeeGhs: z.coerce.number().min(0),
  freeDeliveryThresholdGhs: z.coerce.number().min(0).optional().or(z.literal("")),
  announcement: z.string().max(200),
});

export async function saveSettings(formData: FormData) {
  const profile = await requireAdmin();
  if (!hasRole(profile, ["SUPER_ADMIN"])) return { error: "Only super admins can change settings" };

  const parsed = settingsSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid settings" };
  const d = parsed.data;

  const entries: [string, string][] = [
    ["storeName", d.storeName],
    ["slogan", d.slogan],
    ["tagline", d.tagline],
    ["location", d.location],
    ["currency", d.currency],
    ["whatsappPrimary", d.whatsappPrimary],
    ["whatsappSecondary", d.whatsappSecondary ?? ""],
    ["email", d.email ?? ""],
    ["instagramUrl", d.instagramUrl ?? ""],
    ["tiktokUrl", d.tiktokUrl ?? ""],
    ["facebookUrl", d.facebookUrl ?? ""],
    ["googleBusinessUrl", d.googleBusinessUrl ?? ""],
    ["deliveryFeeGhs", String(d.deliveryFeeGhs)],
    ["freeDeliveryThresholdGhs", d.freeDeliveryThresholdGhs === "" ? "" : String(d.freeDeliveryThresholdGhs)],
    ["announcement", d.announcement],
  ];

  await prisma.$transaction(
    entries.map(([key, value]) =>
      prisma.setting.upsert({ where: { key }, create: { key, value }, update: { value } })
    )
  );

  await logAudit(profile.id, profile.roles[0]?.role, "SETTINGS_UPDATE", "settings", null, { keys: entries.map(([k]) => k) });
  revalidatePath("/admin/settings");
  revalidatePath("/", "layout");
  revalidateTag("business-settings", "max");
  return { ok: true };
}
