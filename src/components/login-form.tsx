"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Mail, MessageCircle, Phone, ShieldCheck } from "lucide-react";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

type Channel = "phone" | "email";
type Step = "input" | "code";

export function LoginForm({ scope = "customer" }: { scope?: "customer" | "admin" }) {
  const router = useRouter();
  const params = useSearchParams();
  const next = params.get("next") || (scope === "admin" ? "/admin" : "/account");

  const [channel, setChannel] = useState<Channel>("phone");
  const [step, setStep] = useState<Step>("input");
  const [identifier, setIdentifier] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [loading, setLoading] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  const isEmail = channel === "email";
  const destination = isEmail ? identifier.trim().toLowerCase() : identifier.trim();

  function startCooldown() {
    setCooldown(60);
    const t = setInterval(() => setCooldown((c) => (c <= 1 ? (clearInterval(t), 0) : c - 1)), 1000);
  }

  function switchChannel(c: Channel) {
    setChannel(c);
    setStep("input");
    setIdentifier("");
    setCode("");
    setError("");
    setInfo("");
  }

  async function requestCode(e: { preventDefault(): void }) {
    e.preventDefault();
    setError(""); setInfo(""); setLoading(true);
    try {
      if (isEmail) {
        const supabase = getSupabaseBrowserClient();
        const { error: otpError } = await supabase.auth.signInWithOtp({
          email: destination,
          options: { shouldCreateUser: true },
        });
        if (otpError) throw new Error(otpError.message);
        setStep("code");
        setInfo(`We emailed a 6-digit code to ${destination}. Check spam if it doesn't arrive.`);
      } else {
        const res = await fetch("/api/auth/otp/request", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ phone: identifier }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error ?? "Could not send code");
        setStep("code");
        setInfo(data.devCode ? `Dev mode: your code is ${data.devCode}` : "We sent a 6-digit code to your WhatsApp.");
      }
      startCooldown();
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
      if (isEmail) {
        const supabase = getSupabaseBrowserClient();
        const { data, error: otpError } = await supabase.auth.verifyOtp({
          email: destination,
          token: code,
          type: "email",
        });
        if (otpError || !data.session) {
          throw new Error(otpError?.message ?? "Invalid or expired code");
        }
        const res = await fetch("/api/auth/session", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ accessToken: data.session.access_token, scope }),
        });
        const body = await res.json();
        if (!res.ok) throw new Error(body.error ?? "Sign-in failed");
      } else {
        const res = await fetch("/api/auth/otp/verify", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ phone: identifier, code, scope }),
        });
        const body = await res.json();
        if (!res.ok) throw new Error(body.error ?? "Verification failed");
      }
      router.push(next);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Verification failed");
    } finally {
      setLoading(false);
    }
  }

  const title =
    scope === "admin" ? "Admin sign in" : step === "input" ? "Sign in or create account" : "Enter your code";
  const subtitle =
    scope === "admin"
      ? "Restricted area — authorized staff only."
      : step === "input"
        ? isEmail
          ? "We'll email you a one-time code — no password needed."
          : "We'll send a one-time code to your WhatsApp — no password needed."
        : `Code sent to ${destination}. Valid for a few minutes.`;

  return (
    <div className="bg-white rounded-3xl border border-blush-100 shadow-card p-8">
      <div className="w-12 h-12 rounded-2xl bg-blush-100 grid place-items-center mx-auto">
        {isEmail ? <Mail className="w-6 h-6 text-blush-600" /> : <MessageCircle className="w-6 h-6 text-blush-600" />}
      </div>
      <h1 className="mt-4 text-2xl font-extrabold text-ink text-center">{title}</h1>
      <p className="mt-2 text-[13px] text-muted text-center">{subtitle}</p>

      {scope === "customer" && step === "input" && (
        <div className="mt-5 grid grid-cols-2 gap-1.5 p-1.5 bg-blush-50 rounded-2xl border border-blush-100">
          {(
            [
              { key: "phone" as Channel, label: "WhatsApp", icon: Phone },
              { key: "email" as Channel, label: "Email", icon: Mail },
            ]
          ).map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              type="button"
              onClick={() => switchChannel(key)}
              className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-[13px] font-bold transition ${
                channel === key
                  ? "bg-white text-blush-700 shadow-sm border border-blush-200"
                  : "text-muted hover:text-ink"
              }`}
            >
              <Icon className="w-4 h-4" /> {label}
            </button>
          ))}
        </div>
      )}

      {step === "input" ? (
        <form onSubmit={requestCode} className="mt-6 space-y-4">
          <div>
            <label className="block text-[11px] font-bold tracking-wide text-muted uppercase mb-1.5">
              {isEmail ? "Email address" : "WhatsApp number"}
            </label>
            <input
              type={isEmail ? "email" : "tel"}
              required
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder={isEmail ? "you@example.com" : "024 123 4567"}
              className="w-full rounded-xl border border-blush-200 bg-blush-50 px-4 py-3 text-sm outline-none focus:border-blush-400 focus:ring-2 focus:ring-blush-200"
            />
          </div>
          {error && <p className="text-[13px] text-red-600 font-semibold">{error}</p>}
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-gradient-to-r from-blush-500 to-blush-700 text-white font-bold text-sm py-3.5 rounded-full hover:opacity-95 transition disabled:opacity-50"
          >
            {loading ? "Sending…" : isEmail ? "Email me a code" : "Send code via WhatsApp"}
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
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => { setStep("input"); setCode(""); setError(""); }}
              className="text-[12px] font-bold text-muted hover:text-ink"
            >
              ← Change {isEmail ? "email" : "number"}
            </button>
            <button
              type="button"
              disabled={cooldown > 0}
              onClick={requestCode}
              className="text-[12px] font-bold text-blush-700 hover:underline disabled:text-muted disabled:no-underline"
            >
              {cooldown > 0 ? `Resend in ${cooldown}s` : "Resend code"}
            </button>
          </div>
        </form>
      )}

      <p className="mt-6 flex items-center justify-center gap-1.5 text-[11px] text-muted">
        <ShieldCheck className="w-3.5 h-3.5 text-blush-500" /> Secured with one-time codes — no passwords stored
      </p>
    </div>
  );
}
