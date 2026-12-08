import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { env, isDbConfigured } from "@/lib/env";
import { normalizePhone, verifyWhatsAppSignature } from "@/lib/security";

export const dynamic = "force-dynamic";

// GET — Meta webhook verification handshake.
export async function GET(req: NextRequest) {
  const url = req.nextUrl;
  const mode = url.searchParams.get("hub.mode");
  const token = url.searchParams.get("hub.verify_token");
  const challenge = url.searchParams.get("hub.challenge");

  if (mode === "subscribe" && token && token === env.WHATSAPP_VERIFY_TOKEN && challenge) {
    return new NextResponse(challenge, { status: 200 });
  }
  return NextResponse.json({ error: "Verification failed" }, { status: 403 });
}

interface WaMessage {
  from?: string;
  id?: string;
  type?: string;
  text?: { body?: string };
}

interface WaStatus {
  id?: string;
  status?: string; // sent | delivered | read | failed
  timestamp?: string;
  recipient_id?: string;
  errors?: { title?: string; message?: string }[];
}

interface WaChangeValue {
  messaging_product?: string;
  metadata?: { phone_number_id?: string };
  messages?: WaMessage[];
  statuses?: WaStatus[];
}

interface WaWebhookPayload {
  object?: string;
  entry?: { changes?: { field?: string; value?: WaChangeValue }[] }[];
}

const OPT_OUT_WORDS = new Set(["stop", "unsubscribe", "unsub", "end", "quit", "cancel"]);
const OPT_IN_WORDS = new Set(["start", "subscribe", "sub", "yes", "join", "optin", "opt in"]);

export async function POST(req: NextRequest) {
  const rawBody = await req.text();

  // Verify the X-Hub-Signature-256 header when an app secret is configured.
  if (env.WHATSAPP_APP_SECRET) {
    const signature = req.headers.get("x-hub-signature-256") ?? "";
    if (!verifyWhatsAppSignature(rawBody, signature, env.WHATSAPP_APP_SECRET)) {
      return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
    }
  }

  let payload: WaWebhookPayload;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }

  if (payload.object !== "whatsapp_business_account" || !isDbConfigured) {
    return NextResponse.json({ ok: true });
  }

  for (const entry of payload.entry ?? []) {
    for (const change of entry.changes ?? []) {
      if (change.field !== "messages") continue;
      const value = change.value;
      if (!value) continue;

      // --- Delivery/read/failure receipts for campaign messages ---
      for (const status of value.statuses ?? []) {
        if (!status.id) continue;
        const data: Record<string, unknown> = {};
        const ts = status.timestamp ? new Date(Number(status.timestamp) * 1000) : new Date();
        if (status.status === "delivered") data.deliveredAt = ts;
        else if (status.status === "read") {
          data.deliveredAt = ts;
          data.readAt = ts;
        } else if (status.status === "failed") {
          data.status = "FAILED";
          data.error = status.errors?.[0]?.message ?? status.errors?.[0]?.title ?? "delivery failed";
        } else {
          continue; // "sent" — already recorded at send time
        }
        await prisma.campaignMessage
          .updateMany({ where: { waMessageId: status.id }, data })
          .catch(() => {});
      }

      // --- Incoming messages: SUBSCRIBE / STOP opt-in management ---
      for (const msg of value.messages ?? []) {
        if (!msg.from) continue;
        const phone = normalizePhone(msg.from);
        const body = (msg.text?.body ?? "").trim().toLowerCase();
        const word = body.split(/\s+/)[0] ?? "";

        if (OPT_OUT_WORDS.has(word)) {
          await prisma.whatsAppSubscriber.upsert({
            where: { phone },
            create: { phone, optedIn: false, source: "whatsapp" },
            update: { optedIn: false },
          });
        } else if (OPT_IN_WORDS.has(word) || body.includes("subscribe")) {
          await prisma.whatsAppSubscriber.upsert({
            where: { phone },
            create: { phone, optedIn: true, source: "whatsapp" },
            update: { optedIn: true },
          });
        } else {
          // Any other inbound message counts as a fresh opt-in signal
          // (customer messaged us first → 24h service window is open anyway).
          await prisma.whatsAppSubscriber.upsert({
            where: { phone },
            create: { phone, optedIn: true, source: "whatsapp" },
            update: { optedIn: true },
          });
        }
      }
    }
  }

  return NextResponse.json({ ok: true });
}
