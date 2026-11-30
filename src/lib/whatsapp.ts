import { env } from "@/lib/env";
import { normalizePhone } from "@/lib/security";

const GRAPH_API = "https://graph.facebook.com/v21.0";

export interface WhatsAppSendResult {
  ok: boolean;
  messageId?: string;
  error?: string;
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

export async function sendOtpWhatsApp(phone: string, code: string): Promise<WhatsAppSendResult> {
  return sendWhatsAppTemplate(phone, env.WHATSAPP_OTP_TEMPLATE_NAME, [code]);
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
