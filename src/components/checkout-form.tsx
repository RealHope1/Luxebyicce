"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { useCart } from "@/components/cart-provider";
import { formatCurrency } from "@/lib/utils";
import type { BusinessSettings } from "@/lib/business";
import { CheckCircle2, AlertCircle, Loader2 } from "lucide-react";

const GHANA_REGIONS = [
  "Ahafo", "Ashanti", "Bono", "Bono East", "Central", "Eastern", "Greater Accra",
  "North East", "Northern", "Oti", "Savannah", "Upper East", "Upper West", "Volta", "Western", "Western North",
];

export function CheckoutForm({ settings }: { settings: BusinessSettings }) {
  const router = useRouter();
  const params = useSearchParams();
  const { lines, subtotal, clear, hydrated } = useCart();

  const [form, setForm] = useState({
    customerName: "",
    phone: "",
    email: "",
    address: "",
    region: "Ashanti",
    city: "",
    instructions: "",
    couponCode: "",
  });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  const deliveryFee =
    settings.freeDeliveryThresholdGhs != null && subtotal >= settings.freeDeliveryThresholdGhs
      ? 0
      : settings.deliveryFeeGhs;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (lines.length === 0) { setError("Your bag is empty."); return; }
    setSubmitting(true);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          email: form.email || undefined,
          instructions: form.instructions || undefined,
          couponCode: form.couponCode || undefined,
          items: lines.map((l) => ({ productId: l.productId, variantId: l.variantId, quantity: l.quantity })),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Checkout failed");
      if (data.authorizationUrl) {
        // Preferred: open Paystack's inline popup so the customer stays on
        // our branded checkout. Falls back to the hosted page on any failure.
        const publicKey = process.env.NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY;
        if (data.accessCode && publicKey) {
          try {
            await loadPaystackScript();
            if (!window.PaystackPop) throw new Error("Paystack popup unavailable");
            const popup = new window.PaystackPop();
            popup.resumeTransaction(data.accessCode, {
              onSuccess: (tx) => {
                window.location.href = `/api/payments/verify?reference=${tx?.reference ?? data.reference}`;
              },
              onCancel: () => {
                setSubmitting(false);
                setError("Payment cancelled — your order is saved. You can complete payment from Track Order or contact us on WhatsApp.");
              },
              onError: () => {
                setSubmitting(false);
                window.location.href = data.authorizationUrl;
              },
              onAbandoned: () => {
                setSubmitting(false);
                setError("Payment window closed — your order is saved. Complete payment from Track Order or contact us on WhatsApp.");
              },
            });
            return;
          } catch {
            // Fall through to hosted checkout redirect.
          }
        }
        window.location.href = data.authorizationUrl;
        return;
      }
      clear();
      router.push(`/checkout/callback?status=pending&order=${data.orderNumber}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Checkout failed. Please try again.");
      setSubmitting(false);
    }
  }

  if (!hydrated) return <div className="py-20 text-center text-muted text-sm">Loading…</div>;

  if (lines.length === 0) {
    return (
      <div className="max-w-md mx-auto text-center py-20">
        <h1 className="text-2xl font-extrabold text-ink">Nothing to check out</h1>
        <Link href="/products" className="inline-block mt-5 bg-blush-700 text-white font-bold text-sm px-8 py-3.5 rounded-full">Browse products</Link>
      </div>
    );
  }

  return (
    <form onSubmit={submit}>
      <h1 className="text-3xl font-extrabold text-ink">Checkout</h1>
      <p className="text-[13px] text-muted mt-1">Complete your order — pay securely with Paystack (MoMo, cards).</p>
      <div className="mt-4 flex flex-wrap gap-2">
        {["SSL-secured payment", "Order saved before you pay", "WhatsApp receipt after payment", "Ghana-wide delivery"].map((t) => (
          <span key={t} className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-blush-800 bg-blush-50 border border-blush-100 rounded-full px-3 py-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-blush-600" /> {t}
          </span>
        ))}
      </div>

      <div className="mt-8 grid lg:grid-cols-[1fr_360px] gap-8 items-start">
        <div className="space-y-6">
          {/* Contact */}
          <section className="bg-white rounded-2xl border border-blush-100 p-6">
            <h2 className="font-extrabold text-ink mb-4">Contact details</h2>
            <div className="grid sm:grid-cols-2 gap-4">
              <Field label="Full name *">
                <input required value={form.customerName} onChange={set("customerName")} className={inputCls} placeholder="Ama Mensah" />
              </Field>
              <Field label="WhatsApp number *">
                <input required type="tel" value={form.phone} onChange={set("phone")} className={inputCls} placeholder="024 123 4567" />
              </Field>
              <Field label="Email (optional)">
                <input type="email" value={form.email} onChange={set("email")} className={inputCls} placeholder="you@email.com" />
              </Field>
            </div>
          </section>

          {/* Delivery */}
          <section className="bg-white rounded-2xl border border-blush-100 p-6">
            <h2 className="font-extrabold text-ink mb-4">Delivery address</h2>
            <div className="space-y-4">
              <Field label="Street address *">
                <textarea required rows={2} value={form.address} onChange={set("address")} className={inputCls} placeholder="House number, street, landmark" />
              </Field>
              <div className="grid sm:grid-cols-2 gap-4">
                <Field label="Region *">
                  <select value={form.region} onChange={set("region")} className={inputCls}>
                    {GHANA_REGIONS.map((r) => <option key={r}>{r}</option>)}
                  </select>
                </Field>
                <Field label="City / town *">
                  <input required value={form.city} onChange={set("city")} className={inputCls} placeholder="Kumasi" />
                </Field>
              </div>
              <Field label="Delivery instructions (optional)">
                <input value={form.instructions} onChange={set("instructions")} className={inputCls} placeholder="Call on arrival, gate code, etc." />
              </Field>
            </div>
          </section>

          {/* Coupon */}
          <section className="bg-white rounded-2xl border border-blush-100 p-6">
            <Field label="Coupon code (optional)">
              <input value={form.couponCode} onChange={set("couponCode")} className={`${inputCls} uppercase`} placeholder="e.g. LUXE10" />
            </Field>
          </section>
        </div>

        {/* Summary */}
        <aside className="bg-white rounded-2xl border border-blush-100 p-6 shadow-soft lg:sticky lg:top-24">
          <h2 className="font-extrabold text-ink">Your order</h2>
          <div className="mt-4 space-y-3 max-h-64 overflow-auto">
            {lines.map((l) => (
              <div key={`${l.productId}-${l.variantId ?? "b"}`} className="flex justify-between gap-3 text-[13px]">
                <span className="text-[#5c4350] line-clamp-1">{l.name}{l.variantName ? ` (${l.variantName})` : ""} × {l.quantity}</span>
                <span className="font-bold whitespace-nowrap">{formatCurrency(l.price * l.quantity)}</span>
              </div>
            ))}
          </div>
          <div className="mt-5 space-y-2 text-[13px] border-t border-blush-100 pt-4">
            <Row label="Subtotal" value={formatCurrency(subtotal)} />
            <Row label="Delivery" value={deliveryFee === 0 ? "Free" : formatCurrency(deliveryFee)} />
            <Row label="Coupon" value="Applied at checkout if valid" muted />
            <Row label="Total" value={formatCurrency(subtotal + deliveryFee)} bold />
          </div>
          {error && (
            <p className="mt-4 flex items-start gap-2 text-[12.5px] text-red-600 font-semibold bg-red-50 rounded-xl px-3.5 py-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" /> {error}
            </p>
          )}
          <button
            type="submit"
            disabled={submitting}
            className="mt-5 w-full inline-flex items-center justify-center gap-2 bg-gradient-to-r from-blush-500 to-blush-700 text-white font-bold text-sm py-4 rounded-full shadow-[0_14px_28px_rgba(192,68,106,0.32)] hover:-translate-y-0.5 transition disabled:opacity-60"
          >
            {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
            {submitting ? "Processing…" : `Pay ${formatCurrency(subtotal + deliveryFee)}`}
          </button>
          <p className="mt-3 text-center text-[10.5px] text-muted">
            Payments secured by Paystack · MTN MoMo · Telecel Cash · AT Money · Visa · Mastercard
          </p>
        </aside>
      </div>
    </form>
  );
}

const inputCls =
  "w-full rounded-xl border border-blush-200 bg-blush-50 px-4 py-3 text-base lg:text-sm outline-none focus:border-blush-400 focus:ring-2 focus:ring-blush-200";

declare global {
  interface Window {
    PaystackPop?: new () => {
      resumeTransaction: (
        accessCode: string,
        callbacks: {
          onSuccess?: (tx: { reference?: string }) => void;
          onCancel?: () => void;
          onError?: (err: { message?: string }) => void;
          onAbandoned?: () => void;
        }
      ) => void;
    };
  }
}

let paystackScriptPromise: Promise<void> | null = null;
function loadPaystackScript(): Promise<void> {
  if (window.PaystackPop) return Promise.resolve();
  if (!paystackScriptPromise) {
    paystackScriptPromise = new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = "https://js.paystack.co/v2/inline.js";
      s.async = true;
      s.onload = () => resolve();
      s.onerror = () => reject(new Error("Failed to load Paystack"));
      document.body.appendChild(s);
    });
  }
  return paystackScriptPromise;
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="block text-[11px] font-bold tracking-wide text-muted uppercase mb-1.5">{label}</span>
      {children}
    </label>
  );
}

function Row({ label, value, bold, muted }: { label: string; value: string; bold?: boolean; muted?: boolean }) {
  return (
    <div className={`flex justify-between ${bold ? "text-base font-extrabold text-ink pt-1" : muted ? "text-muted" : "text-[#5c4350]"}`}>
      <span>{label}</span><span className={bold ? "text-blush-700" : "font-bold"}>{value}</span>
    </div>
  );
}
