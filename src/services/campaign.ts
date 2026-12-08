import { prisma } from "@/lib/prisma";
import {
  sendWhatsAppProductCard,
  sendWhatsAppText,
  type WhatsAppSendResult,
} from "@/lib/whatsapp";
import {
  buildCampaignIntro,
  generateAdCopy,
  generateAdCopyAI,
  getAdProducts,
  type AdProduct,
  type ProductFilter,
} from "@/services/ads";
import { getBusinessSettings } from "@/lib/business";
import { siteUrl } from "@/lib/share";
import type { AdCampaign, CampaignMessage, Prisma } from "@prisma/client";

const SEND_DELAY_MS = 350; // ~3 msgs/sec — well under WhatsApp throughput limits
const MAX_ATTEMPTS = 3;

export interface CreateCampaignInput {
  name: string;
  headline?: string;
  intro?: string;
  filter: ProductFilter;
  scheduledAt?: Date | null;
  sendNow?: boolean;
  dedupe?: boolean; // exclude products already queued in unfinished campaigns
  createdBy?: string | null;
}

// Selects products, creates the campaign + per-product rows, and queues
// one PENDING message per opted-in subscriber per product (+ intro).
export async function createCampaign(input: CreateCampaignInput) {
  let products = await getAdProducts(input.filter);
  if (products.length === 0) {
    throw new Error("No available in-stock products match that selection.");
  }

  if (input.dedupe !== false) {
    const activeProductIds = await prisma.campaignProduct.findMany({
      where: {
        campaign: { status: { in: ["DRAFT", "SCHEDULED", "SENDING"] } },
      },
      select: { productId: true },
    });
    const blocked = new Set(activeProductIds.map((r) => r.productId));
    const before = products.length;
    products = products.filter((p) => !blocked.has(p.id));
    if (products.length === 0) {
      throw new Error(
        `All ${before} matching products are already queued in another unfinished campaign.`
      );
    }
  }

  const intro = input.intro?.trim() || (await buildCampaignIntro(input.headline));
  const sendNow = Boolean(input.sendNow); // explicit send-now wins over a schedule

  const campaign = await prisma.$transaction(async (tx) => {
    const created = await tx.adCampaign.create({
      data: {
        name: input.name,
        headline: input.headline ?? null,
        intro,
        status: sendNow ? "SENDING" : input.scheduledAt ? "SCHEDULED" : "DRAFT",
        scheduledAt: input.scheduledAt ?? null,
        startedAt: sendNow ? new Date() : null,
        createdBy: input.createdBy ?? null,
        productFilter: input.filter as Prisma.InputJsonValue,
        products: {
          create: products.map((p, i) => ({ productId: p.id, position: i })),
        },
      },
      include: { products: true },
    });

    if (sendNow || input.scheduledAt) {
      await queueCampaignMessages(tx, created.id, products);
    }
    return created;
  });

  return campaign;
}

async function queueCampaignMessages(
  db: Prisma.TransactionClient | typeof prisma,
  campaignId: string,
  products: AdProduct[]
) {
  const subscribers = await db.whatsAppSubscriber.findMany({
    where: { optedIn: true },
    select: { id: true, phone: true },
  });
  if (subscribers.length === 0) return { subscribers: 0, messages: 0 };

  // Idempotent: skip if messages already queued for this campaign.
  const existing = await db.campaignMessage.count({ where: { campaignId } });
  if (existing > 0) return { subscribers: subscribers.length, messages: existing };

  const rows: Prisma.CampaignMessageCreateManyInput[] = [];
  for (const sub of subscribers) {
    rows.push({
      campaignId,
      subscriberId: sub.id,
      phone: sub.phone,
      kind: "intro",
      productName: null,
    });
    for (const p of products) {
      rows.push({
        campaignId,
        subscriberId: sub.id,
        phone: sub.phone,
        kind: "product_card",
        productId: p.id,
        productName: p.name,
      });
    }
  }
  await db.campaignMessage.createMany({ data: rows });
  return { subscribers: subscribers.length, messages: rows.length };
}

// Queues messages for a DRAFT/SCHEDULED campaign that doesn't have them yet
// (e.g. created as draft, subscribers added later).
export async function ensureCampaignQueued(campaignId: string) {
  const campaign = await prisma.adCampaign.findUnique({
    where: { id: campaignId },
    include: {
      products: { include: { product: { include: { images: { orderBy: { position: "asc" } }, category: true } } } },
    },
  });
  if (!campaign) throw new Error("Campaign not found");
  if (campaign.status !== "DRAFT" && campaign.status !== "SCHEDULED") {
    throw new Error("Campaign already started");
  }
  const products = campaign.products.map((cp) =>
    toQueuedAdProduct(cp.product as Parameters<typeof toQueuedAdProduct>[0])
  );
  const result = await prisma.$transaction((tx) =>
    queueCampaignMessages(tx, campaignId, products)
  );
  return result;
}

// Minimal AdProduct reconstruction from a CampaignProduct join row.
function toQueuedAdProduct(p: {
  id: string; name: string; slug: string; description: string | null;
  price: unknown; compareAtPrice: unknown; isNewArrival: boolean; stockQuantity: number;
  images: { url: string; alt: string | null; position: number }[];
  category: { name: string };
}): AdProduct {
  const price = Number(p.price);
  const compareAt = p.compareAtPrice ? Number(p.compareAtPrice) : null;
  return {
    id: p.id,
    name: p.name,
    slug: p.slug,
    description: p.description,
    price,
    compareAtPrice: compareAt,
    discountPct: compareAt && compareAt > price ? Math.round((1 - price / compareAt) * 100) : 0,
    imageUrl: p.images[0]?.url ?? null,
    url: `${siteUrl()}/products/${p.slug}?ref=whatsapp`,
    category: p.category.name,
    isNewArrival: p.isNewArrival,
    stockQuantity: p.stockQuantity,
  };
}

// Sends up to `batchSize` pending messages for a campaign. Safe to call
// repeatedly (cron + manual "process now") — each call picks up where the
// last one stopped.
export async function processCampaignBatch(
  campaignId: string,
  batchSize = 40,
  force = false
): Promise<{ processed: number; remaining: number; finished: boolean }> {
  const campaign = await prisma.adCampaign.findUnique({ where: { id: campaignId } });
  if (!campaign) throw new Error("Campaign not found");
  if (!force && campaign.status === "SCHEDULED" && campaign.scheduledAt && campaign.scheduledAt > new Date()) {
    return { processed: 0, remaining: 0, finished: false };
  }
  if (campaign.status === "DRAFT" || campaign.status === "CANCELLED" || campaign.status === "SENT") {
    return { processed: 0, remaining: 0, finished: campaign.status === "SENT" };
  }
  if (campaign.status === "SCHEDULED") {
    await prisma.adCampaign.update({
      where: { id: campaignId },
      data: { status: "SENDING", startedAt: new Date() },
    });
  }

  const settings = await getBusinessSettings();
  const pending = await prisma.campaignMessage.findMany({
    where: { campaignId, status: "PENDING" },
    orderBy: { createdAt: "asc" },
    take: batchSize,
    include: {
      subscriber: { select: { optedIn: true } },
    },
  });

  let processed = 0;
  for (const msg of pending) {
    // Re-check consent at send time — subscribers may have opted out after queueing.
    if (!msg.subscriber.optedIn) {
      await prisma.campaignMessage.update({
        where: { id: msg.id },
        data: { status: "SKIPPED", error: "opted out" },
      });
      processed++;
      continue;
    }
    const result = await deliverCampaignMessage(msg, campaign, settings.storeName);
    processed++;
    await new Promise((r) => setTimeout(r, SEND_DELAY_MS));
    void result;
  }

  const remaining = await prisma.campaignMessage.count({
    where: { campaignId, status: "PENDING" },
  });
  const failed = await prisma.campaignMessage.count({
    where: { campaignId, status: "FAILED", attempts: { gte: MAX_ATTEMPTS } },
  });
  const total = await prisma.campaignMessage.count({ where: { campaignId } });

  if (remaining === 0) {
    const finalStatus = failed === total ? "FAILED" : "SENT";
    await prisma.adCampaign.update({
      where: { id: campaignId },
      data: { status: finalStatus, finishedAt: new Date() },
    });
    return { processed, remaining: 0, finished: true };
  }
  return { processed, remaining, finished: false };
}

async function deliverCampaignMessage(
  msg: CampaignMessage & { subscriber: { optedIn: boolean } },
  campaign: AdCampaign,
  storeName: string
): Promise<WhatsAppSendResult> {
  let result: WhatsAppSendResult;
  try {
    if (msg.kind === "intro") {
      result = await sendWhatsAppText(msg.phone, msgText(campaign));
    } else {
      const product = msg.productId
        ? await prisma.product.findUnique({
            where: { id: msg.productId },
            include: { images: { orderBy: { position: "asc" } }, category: true },
          })
        : null;
      if (!product || product.status !== "ACTIVE" || product.stockQuantity <= 0) {
        result = { ok: false, error: "product unavailable" };
      } else {
        const ad = toQueuedAdProduct(product as Parameters<typeof toQueuedAdProduct>[0]);
        const cp = await prisma.campaignProduct.findUnique({
          where: { campaignId_productId: { campaignId: campaign.id, productId: product.id } },
          select: { adCopy: true },
        });
        const body =
          cp?.adCopy ??
          (await generateAdCopyAI(ad, storeName)) ??
          generateAdCopy(ad, ad.id.length + ad.price, storeName);
        result = await sendWhatsAppProductCard(msg.phone, {
          imageUrl: ad.imageUrl,
          body,
          footer: `${storeName} · ${ad.category}`,
          buttonText: "SHOP NOW",
          buttonUrl: ad.url,
        });
      }
    }
  } catch (e) {
    result = { ok: false, error: e instanceof Error ? e.message : "send failed" };
  }

  const attempts = msg.attempts + 1;
  if (result.ok) {
    await prisma.campaignMessage.update({
      where: { id: msg.id },
      data: { status: "SENT", waMessageId: result.messageId ?? null, sentAt: new Date(), error: null },
    });
  } else {
    const permanent = result.error === "product unavailable";
    await prisma.campaignMessage.update({
      where: { id: msg.id },
      data: {
        status: permanent || attempts >= MAX_ATTEMPTS ? "FAILED" : "PENDING",
        error: result.error ?? "unknown error",
        attempts,
      },
    });
  }
  return result;
}

function msgText(campaign: AdCampaign): string {
  return campaign.intro ?? campaign.headline ?? "New arrivals from Luxebyicce!";
}

// Cron entry point: activate due scheduled campaigns and advance all
// in-flight campaigns by one batch.
export async function processDueCampaigns(batchSize = 40) {
  const now = new Date();
  const due = await prisma.adCampaign.findMany({
    where: { status: "SCHEDULED", scheduledAt: { lte: now } },
    select: { id: true },
  });
  const results: { campaignId: string; processed: number; remaining: number; finished: boolean }[] = [];
  for (const c of due) {
    // Ensure messages are queued (covers campaigns scheduled before subscribers joined).
    await ensureCampaignQueued(c.id).catch(() => {});
  }
  const sending = await prisma.adCampaign.findMany({
    where: { status: { in: ["SCHEDULED", "SENDING"] } },
    select: { id: true },
  });
  for (const c of sending) {
    const r = await processCampaignBatch(c.id, batchSize).catch((e) => ({
      processed: 0,
      remaining: -1,
      finished: false,
      error: e instanceof Error ? e.message : "error",
    }));
    results.push({ campaignId: c.id, ...r });
  }
  return results;
}
