"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Eye, EyeOff, Lock, Mail, ShieldAlert, ShieldCheck } from "lucide-react";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

type Method = "otp" | "password";
type Step = "input" | "code";

function GoogleIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#4285F4" d="M23.5 12.3c0-.9-.1-1.5-.3-2.2H12v4.1h6.5c-.1 1.1-.8 2.7-2.4 3.8l-.02.15 3.5 2.7.24.02c2.2-2 3.5-5 3.5-8.6z" />
      <path fill="#34A853" d="M12 24c3.2 0 5.9-1.1 7.9-2.9l-3.8-2.9c-1 .7-2.4 1.2-4.1 1.2-3.1 0-5.8-2.1-6.8-5l-.14.01-3.6 2.8-.05.13C3.4 21.3 7.4 24 12 24z" />
      <path fill="#FBBC05" d="M5.2 14.4c-.2-.7-.4-1.5-.4-2.4s.1-1.7.4-2.4l-.01-.16-3.7-2.9-.12.06C.5 8.3 0 10.1 0 12s.5 3.7 1.4 5.4l3.8-3z" />
      <path fill="#EA4335" d="M12 4.6c2.3 0 3.8 1 4.7 1.8l3.4-3.3C17.9 1.2 15.2 0 12 0 7.4 0 3.4 2.7 1.4 6.6l3.8 3c1-2.9 3.7-5 6.8-5z" />
    </svg>
  );
}

export function LoginForm({ scope = "customer" }: { scope?: "customer" | "admin" }) {
  const router = useRouter();
  const params = useSearchParams();
  const next = params.get("next") || (scope === "admin" ? "/admin" : "/account");

  const [method, setMethod] = useState<Method>("otp");
  const [step, setStep] = useState<Step>("input");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [loading, setLoading] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  const trimmedEmail = email.trim().toLowerCase();
  const isOtp = method === "otp";

  function startCooldown() {
    setCooldown(60);
    const t = setInterval(() => setCooldown((c) => (c <= 1 ? (clearInterval(t), 0) : c - 1)), 1000);
  }

  function switchMethod(m: Method) {
    setMethod(m);
    setStep("input");
    setCode("");
    setError("");
    setInfo("");
  }

  async function createAppSession(accessToken: string) {
    const res = await fetch("/api/auth/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ accessToken, scope }),
    });
    const body = await res.json();
    if (!res.ok) throw new Error(body.error ?? "Sign-in failed");
  }

  function goToVerified() {
    router.push(`/auth/verified?next=${encodeURIComponent(next)}`);
    router.refresh();
  }

  async function requestCode(e: { preventDefault(): void }) {
    e.preventDefault();
    setError(""); setInfo(""); setLoading(true);
    try {
      const supabase = getSupabaseBrowserClient();
      const { error: otpError } = await supabase.auth.signInWithOtp({
        email: trimmedEmail,
        options: {
          // Admin sign-in must never create accounts — only existing
          // Supabase users can request a code on the admin portal.
          shouldCreateUser: scope !== "admin",
          emailRedirectTo: `${window.location.origin}/auth/verified?next=${encodeURIComponent(next)}`,
        },
      });
      if (otpError) throw new Error(otpError.message);
      setStep("code");
      setInfo(`We emailed a 6-digit code to ${trimmedEmail}.`);
      startCooldown();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send code");
    } finally {
      setLoading(false);
    }
  }

  async function verifyCode(e: React.FormEvent) {
    e.preventDefault();
    setError(""); setLoading(true);
    try {
      const supabase = getSupabaseBrowserClient();
      const { data, error: otpError } = await supabase.auth.verifyOtp({
        email: trimmedEmail,
        token: code,
        type: "email",
      });
      if (otpError || !data.session) {
        throw new Error(otpError?.message ?? "Invalid or expired code");
      }
      await createAppSession(data.session.access_token);
      goToVerified();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Verification failed");
    } finally {
      setLoading(false);
    }
  }

  async function signInWithGoogle() {
    setError(""); setInfo(""); setLoading(true);
    try {
      const supabase = getSupabaseBrowserClient();
      const { error: oauthError } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}&scope=${scope}`,
          queryParams: { prompt: "select_account" },
        },
      });
      if (oauthError) throw new Error(oauthError.message);
      // Browser redirects to Google — nothing else to do here.
    } catch (err) {
      setError(err instanceof Error ? err.message : "Google sign-in failed");
      setLoading(false);
    }
  }

  async function signInWithPassword(e: React.FormEvent) {
    e.preventDefault();
    setError(""); setInfo(""); setLoading(true);
    try {
      const supabase = getSupabaseBrowserClient();
      const { data, error: signInError } = await supabase.auth.signInWithPassword({
        email: trimmedEmail,
        password,
      });
      if (signInError) throw new Error(signInError.message);
      if (!data.session) throw new Error("Sign-in failed — please try again.");
      await createAppSession(data.session.access_token);
      router.push(next);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  const title =
    scope === "admin"
      ? "Admin sign in"
      : step === "code"
        ? "Enter your code"
        : method === "otp"
          ? "Sign in or create account"
          : "Welcome back";
  const subtitle =
    scope === "admin"
      ? "Restricted area — authorized staff only."
      : step === "code"
        ? `Code sent to ${trimmedEmail}. Valid for a few minutes.`
        : method === "otp"
          ? "We'll email you a one-time code — no password needed."
          : "Sign in to track orders, save addresses and check out faster.";

  return (
    <div className={`rounded-3xl border shadow-card p-6 sm:p-8 ${scope === "admin" ? "bg-ink border-ink/10" : "bg-white border-blush-100"}`}>
      <div className={`w-12 h-12 rounded-2xl grid place-items-center mx-auto ${scope === "admin" ? "bg-white/10" : "bg-blush-100"}`}>
        {scope === "admin" ? (
          <ShieldAlert className="w-6 h-6 text-blush-400" />
        ) : (
          <Mail className="w-6 h-6 text-blush-600" />
        )}
      </div>
      <h1 className={`mt-4 text-2xl font-extrabold text-center ${scope === "admin" ? "text-white" : "text-ink"}`}>{title}</h1>
      <p className={`mt-2 text-[13px] text-center ${scope === "admin" ? "text-white/60" : "text-muted"}`}>{subtitle}</p>
      {scope === "admin" && (
        <p className="mt-3 text-center">
          <span className="inline-flex items-center gap-1.5 text-[10px] font-extrabold tracking-[0.18em] uppercase text-blush-300 bg-white/10 border border-white/15 rounded-full px-3 py-1">
            <ShieldCheck className="w-3 h-3" /> Authorized personnel only
          </span>
        </p>
      )}

      {step === "input" && (
        <>
        <button
          type="button"
          onClick={signInWithGoogle}
          disabled={loading}
          className={`mt-5 w-full inline-flex items-center justify-center gap-2.5 rounded-full border px-5 py-3 text-sm font-bold transition disabled:opacity-50 ${
            scope === "admin"
              ? "border-white/20 text-white hover:bg-white/10"
              : "border-blush-200 bg-white text-ink hover:bg-blush-50"
          }`}
        >
          <GoogleIcon className="w-4 h-4" />
          Continue with Google
        </button>
        <div className={`mt-4 flex items-center gap-3 text-[10px] font-bold tracking-[0.2em] uppercase ${scope === "admin" ? "text-white/40" : "text-muted"}`}>
          <span className="h-px flex-1 bg-current opacity-30" /> or {isOtp ? "email code" : "password"} <span className="h-px flex-1 bg-current opacity-30" />
        </div>
        <div className={`mt-4 grid grid-cols-2 gap-1.5 p-1.5 rounded-2xl border ${scope === "admin" ? "bg-white/10 border-white/15" : "bg-blush-50 border-blush-100"}`}>
          {(
            [
              { key: "otp" as Method, label: "Email code" },
              { key: "password" as Method, label: "Password" },
            ]
          ).map(({ key, label }) => (
            <button
              key={key}
              type="button"
              onClick={() => switchMethod(key)}
              className={`rounded-xl py-2.5 text-[13px] font-bold transition ${
                method === key
                  ? scope === "admin"
                    ? "bg-white text-ink shadow-sm"
                    : "bg-white text-blush-700 shadow-sm border border-blush-200"
                  : scope === "admin"
                    ? "text-white/60 hover:text-white"
                    : "text-muted hover:text-ink"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        </>
      )}

      {step === "code" ? (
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
            disabled={loading || code.length !== 6}
            className="w-full bg-gradient-to-r from-blush-500 to-blush-700 text-white font-bold text-sm py-3.5 rounded-full hover:opacity-95 transition disabled:opacity-50"
          >
            {loading ? "Verifying…" : "Verify & continue"}
          </button>
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => { setStep("input"); setCode(""); setError(""); }}
              className="text-[12px] font-bold text-muted hover:text-ink"
            >
              ← Change email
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
      ) : isOtp ? (
        <form onSubmit={requestCode} className="mt-6 space-y-4">
          <div>
            <label className="block text-[11px] font-bold tracking-wide text-muted uppercase mb-1.5">Email address</label>
            <div className="relative">
              <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-blush-400" />
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-xl border border-blush-200 bg-blush-50 pl-11 pr-4 py-3 text-base outline-none focus:border-blush-400 focus:ring-2 focus:ring-blush-200"
              />
            </div>
          </div>
          {error && <p className="text-[13px] text-red-600 font-semibold">{error}</p>}
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-gradient-to-r from-blush-500 to-blush-700 text-white font-bold text-sm py-3.5 rounded-full hover:opacity-95 transition disabled:opacity-50"
          >
            {loading ? "Sending…" : "Email me a code"}
          </button>
        </form>
      ) : (
        <form onSubmit={signInWithPassword} className="mt-6 space-y-4">
          <div>
            <label className="block text-[11px] font-bold tracking-wide text-muted uppercase mb-1.5">Email address</label>
            <div className="relative">
              <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-blush-400" />
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-xl border border-blush-200 bg-blush-50 pl-11 pr-4 py-3 text-base outline-none focus:border-blush-400 focus:ring-2 focus:ring-blush-200"
              />
            </div>
          </div>
          <div>
            <label className="block text-[11px] font-bold tracking-wide text-muted uppercase mb-1.5">Password</label>
            <div className="relative">
              <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-blush-400" />
              <input
                type={showPassword ? "text" : "password"}
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Your password"
                className="w-full rounded-xl border border-blush-200 bg-blush-50 pl-11 pr-11 py-3 text-base outline-none focus:border-blush-400 focus:ring-2 focus:ring-blush-200"
              />
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-blush-400 hover:text-blush-600"
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>
          {error && <p className="text-[13px] text-red-600 font-semibold">{error}</p>}
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-gradient-to-r from-blush-500 to-blush-700 text-white font-bold text-sm py-3.5 rounded-full hover:opacity-95 transition disabled:opacity-50"
          >
            {loading ? "Signing in…" : "Sign in"}
          </button>
        </form>
      )}

      <p className={`mt-6 flex items-center justify-center gap-1.5 text-[11px] ${scope === "admin" ? "text-white/40" : "text-muted"}`}>
        <ShieldCheck className={`w-3.5 h-3.5 ${scope === "admin" ? "text-blush-400" : "text-blush-500"}`} /> One-time codes expire quickly and work once
      </p>
    </div>
  );
}
