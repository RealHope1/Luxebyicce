"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { MessageCircle, ShieldCheck } from "lucide-react";

export function LoginForm({ scope = "customer" }: { scope?: "customer" | "admin" }) {
  const router = useRouter();
  const params = useSearchParams();
  const next = params.get("next") || (scope === "admin" ? "/admin" : "/account");

  const [step, setStep] = useState<"phone" | "code">("phone");
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [loading, setLoading] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  async function requestCode(e: React.FormEvent) {
    e.preventDefault();
    setError(""); setInfo(""); setLoading(true);
    try {
      const res = await fetch("/api/auth/otp/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Could not send code");
      setStep("code");
      setInfo(data.devCode ? `Dev mode: your code is ${data.devCode}` : "We sent a 6-digit code to your WhatsApp.");
      setCooldown(60);
      const t = setInterval(() => setCooldown((c) => (c <= 1 ? (clearInterval(t), 0) : c - 1)), 1000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  async function verifyCode(e: React.FormEvent) {
    e.preventDefault();
    setError(""); setLoading(true);
    try {
      const res = await fetch("/api/auth/otp/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone, code, scope }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Verification failed");
      router.push(next);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Verification failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="bg-white rounded-3xl border border-blush-100 shadow-card p-8">
      <div className="w-12 h-12 rounded-2xl bg-blush-100 grid place-items-center mx-auto">
        <MessageCircle className="w-6 h-6 text-blush-600" />
      </div>
      <h1 className="mt-4 text-2xl font-extrabold text-ink text-center">
        {scope === "admin" ? "Admin sign in" : step === "phone" ? "Sign in or create account" : "Enter your code"}
      </h1>
      <p className="mt-2 text-[13px] text-muted text-center">
        {scope === "admin"
          ? "Restricted area — authorized staff only."
          : step === "phone"
            ? "We'll send a one-time code to your WhatsApp — no password needed."
            : `Code sent to ${phone}. Valid for 5 minutes.`}
      </p>

      {step === "phone" ? (
        <form onSubmit={requestCode} className="mt-6 space-y-4">
          <div>
            <label className="block text-[11px] font-bold tracking-wide text-muted uppercase mb-1.5">WhatsApp number</label>
            <input
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="024 123 4567"
              className="w-full rounded-xl border border-blush-200 bg-blush-50 px-4 py-3 text-sm outline-none focus:border-blush-400 focus:ring-2 focus:ring-blush-200"
            />
          </div>
          {error && <p className="text-[13px] text-red-600 font-semibold">{error}</p>}
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-gradient-to-r from-blush-500 to-blush-700 text-white font-bold text-sm py-3.5 rounded-full hover:opacity-95 transition disabled:opacity-50"
          >
            {loading ? "Sending…" : "Send code via WhatsApp"}
          </button>
        </form>
      ) : (
        <form onSubmit={verifyCode} className="mt-6 space-y-4">
          <div>
            <label className="block text-[11px] font-bold tracking-wide text-muted uppercase mb-1.5">6-digit code</label>
            <input
              type="text"
              inputMode="numeric"
              pattern="\d{6}"
              maxLength={6}
              required
              autoFocus
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
              placeholder="••••••"
              className="w-full rounded-xl border border-blush-200 bg-blush-50 px-4 py-3.5 text-center text-2xl font-extrabold tracking-[0.5em] outline-none focus:border-blush-400 focus:ring-2 focus:ring-blush-200"
            />
          </div>
          {info && <p className="text-[13px] text-green-700 font-semibold bg-green-50 rounded-xl px-4 py-2.5">{info}</p>}
          {error && <p className="text-[13px] text-red-600 font-semibold">{error}</p>}
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-gradient-to-r from-blush-500 to-blush-700 text-white font-bold text-sm py-3.5 rounded-full hover:opacity-95 transition disabled:opacity-50"
          >
            {loading ? "Verifying…" : "Verify & sign in"}
          </button>
          <button
            type="button"
            disabled={cooldown > 0}
            onClick={() => { setStep("phone"); requestCode(new Event("submit") as unknown as React.FormEvent); }}
            className="w-full text-[12px] font-bold text-blush-700 hover:underline disabled:text-muted disabled:no-underline"
          >
            {cooldown > 0 ? `Resend code in ${cooldown}s` : "Resend code"}
          </button>
        </form>
      )}

      <p className="mt-6 flex items-center justify-center gap-1.5 text-[11px] text-muted">
        <ShieldCheck className="w-3.5 h-3.5 text-blush-500" /> Secured with encrypted OTP verification
      </p>
    </div>
  );
}
