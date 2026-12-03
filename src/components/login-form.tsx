"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Eye, EyeOff, Lock, Mail, ShieldCheck } from "lucide-react";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

type Mode = "signin" | "signup";

export function LoginForm({ scope = "customer" }: { scope?: "customer" | "admin" }) {
  const router = useRouter();
  const params = useSearchParams();
  const next = params.get("next") || (scope === "admin" ? "/admin" : "/account");

  const [mode, setMode] = useState<Mode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [loading, setLoading] = useState(false);

  const trimmedEmail = email.trim().toLowerCase();

  async function finishSignIn(accessToken: string) {
    const res = await fetch("/api/auth/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ accessToken, scope }),
    });
    const body = await res.json();
    if (!res.ok) throw new Error(body.error ?? "Sign-in failed");
    router.push(next);
    router.refresh();
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(""); setInfo(""); setLoading(true);
    try {
      const supabase = getSupabaseBrowserClient();

      if (mode === "signup") {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: trimmedEmail,
          password,
          options: { emailRedirectTo: `${window.location.origin}/auth/login` },
        });
        if (signUpError) throw new Error(signUpError.message);
        if (data.session) {
          await finishSignIn(data.session.access_token);
        } else {
          setInfo("Account created — check your email to confirm, then sign in.");
          setMode("signin");
          setPassword("");
        }
      } else {
        const { data, error: signInError } = await supabase.auth.signInWithPassword({
          email: trimmedEmail,
          password,
        });
        if (signInError) throw new Error(signInError.message);
        if (!data.session) throw new Error("Sign-in failed — please try again.");
        await finishSignIn(data.session.access_token);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  const title = scope === "admin" ? "Admin sign in" : mode === "signin" ? "Welcome back" : "Create your account";
  const subtitle =
    scope === "admin"
      ? "Restricted area — authorized staff only."
      : mode === "signin"
        ? "Sign in to track orders, save addresses and check out faster."
        : "Join Luxebyicce — it takes less than a minute.";

  return (
    <div className="bg-white rounded-3xl border border-blush-100 shadow-card p-8">
      <div className="w-12 h-12 rounded-2xl bg-blush-100 grid place-items-center mx-auto">
        <Lock className="w-6 h-6 text-blush-600" />
      </div>
      <h1 className="mt-4 text-2xl font-extrabold text-ink text-center">{title}</h1>
      <p className="mt-2 text-[13px] text-muted text-center">{subtitle}</p>

      {scope === "customer" && (
        <div className="mt-5 grid grid-cols-2 gap-1.5 p-1.5 bg-blush-50 rounded-2xl border border-blush-100">
          {(
            [
              { key: "signin" as Mode, label: "Sign in" },
              { key: "signup" as Mode, label: "Create account" },
            ]
          ).map(({ key, label }) => (
            <button
              key={key}
              type="button"
              onClick={() => { setMode(key); setError(""); setInfo(""); }}
              className={`rounded-xl py-2.5 text-[13px] font-bold transition ${
                mode === key
                  ? "bg-white text-blush-700 shadow-sm border border-blush-200"
                  : "text-muted hover:text-ink"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      )}

      <form onSubmit={onSubmit} className="mt-6 space-y-4">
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
              className="w-full rounded-xl border border-blush-200 bg-blush-50 pl-11 pr-4 py-3 text-sm outline-none focus:border-blush-400 focus:ring-2 focus:ring-blush-200"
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
              minLength={mode === "signup" ? 8 : 1}
              autoComplete={mode === "signup" ? "new-password" : "current-password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={mode === "signup" ? "At least 8 characters" : "Your password"}
              className="w-full rounded-xl border border-blush-200 bg-blush-50 pl-11 pr-11 py-3 text-sm outline-none focus:border-blush-400 focus:ring-2 focus:ring-blush-200"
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

        {info && <p className="text-[13px] text-green-700 font-semibold bg-green-50 rounded-xl px-4 py-2.5">{info}</p>}
        {error && <p className="text-[13px] text-red-600 font-semibold">{error}</p>}

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-gradient-to-r from-blush-500 to-blush-700 text-white font-bold text-sm py-3.5 rounded-full hover:opacity-95 transition disabled:opacity-50"
        >
          {loading ? "Please wait…" : mode === "signin" ? "Sign in" : "Create account"}
        </button>
      </form>

      <p className="mt-6 flex items-center justify-center gap-1.5 text-[11px] text-muted">
        <ShieldCheck className="w-3.5 h-3.5 text-blush-500" /> Passwords are hashed and stored by Supabase Auth — never by us
      </p>
    </div>
  );
}
