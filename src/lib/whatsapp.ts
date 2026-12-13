import { env } from "@/lib/env";
import { normalizePhone } from "@/lib/security";

const GRAPH_API = "https://graph.facebook.com/v25.0";

export interface WhatsAppSendResult {
  ok: boolean;
  messageId?: string;
  error?: string;
}

async function postToGraph(payload: Record<string, unknown>): Promise<WhatsAppSendResult> {
  if (!env.WHATSAPP_ACCESS_TOKEN || !env.WHATSAPP_PHONE_NUMBER_ID) {
    return { ok: false, error: "WhatsApp credentials not configured" };
  }
  const res = await fetch(`${GRAPH_API}/${env.WHATSAPP_PHONE_NUMBER_ID}/messages`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.WHATSAPP_ACCESS_TOKEN}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) return { ok: false, error: json?.error?.message ?? `HTTP ${res.status}` };
  return { ok: true, messageId: json?.messages?.[0]?.id };
}

function basePayload(to: string) {
  return {
    messaging_product: "whatsapp",
    recipient_type: "individual",
    to: normalizePhone(to),
  };
}

// Sends a free-form text message (only works inside the 24h customer service window).
export async function sendWhatsAppText(to: string, body: string): Promise<WhatsAppSendResult> {
  if (!env.WHATSAPP_ACCESS_TOKEN || !env.WHATSAPP_PHONE_NUMBER_ID) {
    return { ok: false, error: "WhatsApp credentials not configured" };
  }
  const res = await fetch(`${GRAPH_API}/${env.WHATSAPP_PHONE_NUMBER_ID}/messages`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.WHATSAPP_ACCESS_TOKEN}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      recipient_type: "individual",
      to: normalizePhone(to),
      type: "text",
      text: { body },
    }),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) return { ok: false, error: json?.error?.message ?? `HTTP ${res.status}` };
  return { ok: true, messageId: json?.messages?.[0]?.id };
}

// Sends a template message (required for OTP / notifications outside the 24h window).
// The template must be pre-approved in Meta Business Manager with an {{1}} body parameter for the code.
export async function sendWhatsAppTemplate(
  to: string,
  templateName: string,
  bodyParams: string[]
): Promise<WhatsAppSendResult> {
  if (!env.WHATSAPP_ACCESS_TOKEN || !env.WHATSAPP_PHONE_NUMBER_ID) {
    return { ok: false, error: "WhatsApp credentials not configured" };
  }
  const res = await fetch(`${GRAPH_API}/${env.WHATSAPP_PHONE_NUMBER_ID}/messages`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.WHATSAPP_ACCESS_TOKEN}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      to: normalizePhone(to),
      type: "template",
      template: {
        name: templateName,
        language: { code: "en" },
        components: [
          {
            type: "body",
            parameters: bodyParams.map((text) => ({ type: "text", text })),
          },
        ],
      },
    }),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) return { ok: false, error: json?.error?.message ?? `HTTP ${res.status}` };
  return { ok: true, messageId: json?.messages?.[0]?.id };
}

// Sends an image message (product photo) with a caption.
// Caption supports *bold*, ~strikethrough~, _italic_ and clickable links.
export async function sendWhatsAppImage(
  to: string,
  imageUrl: string,
  caption?: string
): Promise<WhatsAppSendResult> {
  return postToGraph({
    ...basePayload(to),
    type: "image",
    image: { link: imageUrl, ...(caption ? { caption: caption.slice(0, 1024) } : {}) },
  });
}

export interface ProductCardMessage {
  imageUrl?: string | null;
  body: string; // max ~1024 chars
  footer?: string;
  buttonText?: string; // max 20 chars
  buttonUrl: string;
}

// Sends a WhatsApp interactive product card: image header + promo body +
// a "SHOP NOW" call-to-action button that deep-links to the product page.
export async function sendWhatsAppProductCard(
  to: string,
  card: ProductCardMessage
): Promise<WhatsAppSendResult> {
  const interactive: Record<string, unknown> = {
    type: "cta_url",
    body: { text: card.body.slice(0, 1024) },
    action: {
      name: "cta_url",
      parameters: {
        display_text: (card.buttonText ?? "SHOP NOW").slice(0, 20),
        url: card.buttonUrl,
      },
    },
  };
  if (card.imageUrl) {
    interactive.header = { type: "image", image: { link: card.imageUrl } };
  }
  if (card.footer) {
    interactive.footer = { text: card.footer.slice(0, 60) };
  }
  return postToGraph({ ...basePayload(to), type: "interactive", interactive });
}

export async function sendOtpWhatsApp(phone: string, code: string): Promise<WhatsAppSendResult> {
  return sendWhatsAppTemplate(phone, env.WHATSAPP_OTP_TEMPLATE_NAME, [code]);
}

export async function sendOrderReceiptWhatsApp(
  phone: string,
  receiptText: string
): Promise<WhatsAppSendResult> {
  return sendWhatsAppText(phone, receiptText);
}

export async function sendOrderConfirmationWhatsApp(
  phone: string,
  orderNumber: string,
  total: string
): Promise<WhatsAppSendResult> {
  return sendWhatsAppText(
    phone,
    `Hello! Your Luxebyicce order ${orderNumber} has been confirmed. Total: ${total}. We'll notify you when it ships. Thank you for shopping with us!`
  );
}

export async function sendOrderStatusWhatsApp(
  phone: string,
  orderNumber: string,
  status: string
): Promise<WhatsAppSendResult> {
  return sendWhatsAppText(
    phone,
    `Update on your Luxebyicce order ${orderNumber}: status is now "${status}". Track it anytime at your account dashboard.`
  );
}
