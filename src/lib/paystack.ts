import { env } from "@/lib/env";

const PAYSTACK_BASE = "https://api.paystack.co";

export interface PaystackInitResponse {
  status: boolean;
  message: string;
  data?: {
    authorization_url: string;
    access_code: string;
    reference: string;
  };
}

export interface PaystackVerifyResponse {
  status: boolean;
  message: string;
  data?: {
    id: number;
    status: "success" | "failed" | "abandoned" | "pending" | "ongoing" | "processing" | "queued" | "reversed";
    reference: string;
    amount: number; // kobo
    currency: string;
    channel: string;
    paid_at: string | null;
    gateway_response: string;
    metadata?: Record<string, unknown>;
  };
}

async function paystackFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${PAYSTACK_BASE}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${env.PAYSTACK_SECRET_KEY}`,
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
    cache: "no-store",
  });
  const json = await res.json();
  if (!res.ok || json.status === false) {
    throw new Error(json.message ?? `Paystack request failed (${res.status})`);
  }
  return json as T;
}

export async function initializeTransaction(params: {
  email: string;
  amountPesewas: number;
  reference: string;
  callbackUrl: string;
  channels?: string[];
  metadata?: Record<string, unknown>;
}) {
  const res = await paystackFetch<PaystackInitResponse>("/transaction/initialize", {
    method: "POST",
    body: JSON.stringify({
      email: params.email,
      amount: params.amountPesewas,
      reference: params.reference,
      callback_url: params.callbackUrl,
      channels: params.channels ?? [
        "mobile_money",
        "card",
      ],
      metadata: params.metadata,
    }),
  });
  return res.data!;
}

export async function verifyTransaction(reference: string) {
  const res = await paystackFetch<PaystackVerifyResponse>(
    `/transaction/verify/${encodeURIComponent(reference)}`
  );
  return res.data!;
}

export async function refundTransaction(params: {
  transactionReference: string;
  amountPesewas?: number;
}) {
  return paystackFetch<{ status: boolean; message: string; data?: unknown }>(
    "/refund",
    {
      method: "POST",
      body: JSON.stringify({
        transaction: params.transactionReference,
        ...(params.amountPesewas ? { amount: params.amountPesewas } : {}),
      }),
    }
  );
}
