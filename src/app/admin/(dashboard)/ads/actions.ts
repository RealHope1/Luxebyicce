"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireAdmin, logAudit, hasRole } from "@/lib/auth";
import { normalizePhone, isValidGhanaPhone } from "@/lib/security";
import { createCampaign, ensureCampaignQueued, processCampaignBatch } from "@/services/campaign";
import { z } from "zod";

const campaignSchema = z.object({
  name: z.string().min(3).max(120),
  headline: z.string().max(300).optional().or(z.literal("")),
  intro: z.string().max(2000).optional().or(z.literal("")),
  categorySlug: z.string().max(60).optional().or(z.literal("")),
  promoOnly: z.coerce.boolean().optional(),
  newArrivalsOnly: z.coerce.boolean().optional(),
  search: z.string().max(100).optional().or(z.literal("")),
  productIds: z.string().optional(), // comma-separated explicit selection
  scheduleAt: z.string().optional().or(z.literal("")),
  sendNow: z.coerce.boolean().optional(),
});

export async function createAdCampaign(formData: FormData) {
  const profile = await requireAdmin();
  if (!hasRole(profile, ["SUPER_ADMIN", "STORE_ADMIN"])) {
    return { error: "Insufficient permissions" };
  }

  const parsed = campaignSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid campaign data" };
  const d = parsed.data;

  const productIds = d.productIds?.split(",").map((s) => s.trim()).filter(Boolean);
  const filter = {
    productIds: productIds?.length ? productIds : undefined,
    categorySlug: d.categorySlug || undefined,
    promoOnly: d.promoOnly || undefined,
    newArrivalsOnly: d.newArrivalsOnly || undefined,
    search: d.search || undefined,
  };

  let scheduledAt: Date | undefined;
  if (d.scheduleAt) {
    scheduledAt = new Date(d.scheduleAt);
    if (Number.isNaN(scheduledAt.getTime())) return { error: "Invalid schedule date" };
    if (scheduledAt.getTime() < Date.now() - 60_000) return { error: "Schedule must be in the future" };
  }

  try {
    const campaign = await createCampaign({
      name: d.name,
      headline: d.headline || undefined,
      intro: d.intro || undefined,
      filter,
      scheduledAt,
      sendNow: d.sendNow,
      createdBy: profile.id,
    });
    await logAudit(profile.id, profile.roles[0]?.role, "CAMPAIGN_CREATE", "ad_campaign", campaign.id, {
      name: d.name,
      sendNow: Boolean(d.sendNow),
      scheduledAt: scheduledAt?.toISOString() ?? null,
    });
    if (d.sendNow) {
      // Drain as many messages as fit in the action's time budget; the cron
      // worker (or external cron hitting /api/cron/campaigns) continues the rest.
      const deadline = Date.now() + 45_000;
      while (Date.now() < deadline) {
        const r = await processCampaignBatch(campaign.id, 40, true).catch(() => null);
        if (!r || r.finished || r.processed === 0) break;
      }
    }
    redirect(`/admin/ads/${campaign.id}`);
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Could not create campaign" };
  }
}

export async function queueCampaignAction(campaignId: string) {
  const profile = await requireAdmin();
  try {
    const result = await ensureCampaignQueued(campaignId);
    await logAudit(profile.id, profile.roles[0]?.role, "CAMPAIGN_QUEUE", "ad_campaign", campaignId, result);
    return { ok: true, ...result };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Could not queue campaign" };
  }
}

export async function processCampaignAction(campaignId: string, batchSize = 40) {
  const profile = await requireAdmin();
  try {
    // Make sure messages exist before sending.
    const campaign = await prisma.adCampaign.findUnique({ where: { id: campaignId }, select: { status: true } });
    if (campaign?.status === "DRAFT" || campaign?.status === "SCHEDULED") {
      await ensureCampaignQueued(campaignId);
    }
    const result = await processCampaignBatch(campaignId, batchSize, true);
    await logAudit(profile.id, profile.roles[0]?.role, "CAMPAIGN_PROCESS", "ad_campaign", campaignId, result);
    revalidatePath(`/admin/ads/${campaignId}`);
    return { ok: true, ...result };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Processing failed" };
  }
}

export async function cancelCampaignAction(campaignId: string) {
  const profile = await requireAdmin();
  if (!hasRole(profile, ["SUPER_ADMIN", "STORE_ADMIN"])) return { error: "Insufficient permissions" };
  await prisma.adCampaign.updateMany({
    where: { id: campaignId, status: { in: ["DRAFT", "SCHEDULED", "SENDING"] } },
    data: { status: "CANCELLED", finishedAt: new Date() },
  });
  await prisma.campaignMessage.updateMany({
    where: { campaignId, status: "PENDING" },
    data: { status: "SKIPPED", error: "campaign cancelled" },
  });
  await logAudit(profile.id, profile.roles[0]?.role, "CAMPAIGN_CANCEL", "ad_campaign", campaignId);
  revalidatePath(`/admin/ads/${campaignId}`);
  return { ok: true };
}

// --- Subscribers ------------------------------------------------------------

const subscriberSchema = z.object({
  phone: z.string().min(9),
  name: z.string().max(120).optional().or(z.literal("")),
});

export async function addSubscriberAction(formData: FormData) {
  const profile = await requireAdmin();
  const parsed = subscriberSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: "Enter a valid phone number" };
  const phone = normalizePhone(parsed.data.phone);
  if (!isValidGhanaPhone(phone)) return { error: "Enter a valid Ghana phone number (e.g. 024 123 4567)" };
  await prisma.whatsAppSubscriber.upsert({
    where: { phone },
    create: { phone, name: parsed.data.name || null, optedIn: true, source: "admin" },
    update: { optedIn: true, name: parsed.data.name || undefined },
  });
  await logAudit(profile.id, profile.roles[0]?.role, "SUBSCRIBER_ADD", "whatsapp_subscriber", phone);
  revalidatePath("/admin/ads/subscribers");
  return { ok: true };
}

export async function importSubscribersAction(formData: FormData) {
  const profile = await requireAdmin();
  const raw = String(formData.get("phones") ?? "");
  const lines = raw.split(/[\n,;]+/).map((s) => s.trim()).filter(Boolean);
  let added = 0;
  let skipped = 0;
  for (const line of lines.slice(0, 500)) {
    const phone = normalizePhone(line);
    if (!isValidGhanaPhone(phone)) { skipped++; continue; }
    await prisma.whatsAppSubscriber.upsert({
      where: { phone },
      create: { phone, optedIn: true, source: "import" },
      update: {},
    });
    added++;
  }
  await logAudit(profile.id, profile.roles[0]?.role, "SUBSCRIBER_IMPORT", "whatsapp_subscriber", null, { added, skipped });
  revalidatePath("/admin/ads/subscribers");
  return { ok: true, added, skipped };
}

export async function toggleSubscriberAction(id: string, optedIn: boolean) {
  const profile = await requireAdmin();
  await prisma.whatsAppSubscriber.update({ where: { id }, data: { optedIn } });
  await logAudit(profile.id, profile.roles[0]?.role, optedIn ? "SUBSCRIBER_OPTIN" : "SUBSCRIBER_OPTOUT", "whatsapp_subscriber", id);
  revalidatePath("/admin/ads/subscribers");
  return { ok: true };
}

export async function deleteSubscriberAction(id: string) {
  const profile = await requireAdmin();
  if (!hasRole(profile, ["SUPER_ADMIN", "STORE_ADMIN"])) return { error: "Insufficient permissions" };
  await prisma.whatsAppSubscriber.delete({ where: { id } });
  await logAudit(profile.id, profile.roles[0]?.role, "SUBSCRIBER_DELETE", "whatsapp_subscriber", id);
  revalidatePath("/admin/ads/subscribers");
  return { ok: true };
}
