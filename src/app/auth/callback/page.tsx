"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

function safeNext(raw: string | null): string {
  return raw && raw.startsWith("/") && !raw.startsWith("//") ? raw : "/account";
}

function OAuthCallback() {
  const router = useRouter();
  const params = useSearchParams();
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const oauthError = params.get("error_description") ?? params.get("error");
      if (oauthError) {
        setError(decodeURIComponent(oauthError));
        return;
      }
      const code = params.get("code");
      if (!code) {
        setError("Missing sign-in code. Please try again.");
        return;
      }
      const next = safeNext(params.get("next"));
      const scope = params.get("scope") === "admin" ? "admin" : "customer";
      try {
        const supabase = getSupabaseBrowserClient();
        const { data, error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);
        if (exchangeError || !data.session) {
          throw new Error(exchangeError?.message ?? "Sign-in failed");
        }
        const res = await fetch("/api/auth/session", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ accessToken: data.session.access_token, scope }),
        });
        const body = await res.json();
        if (!res.ok) throw new Error(body.error ?? "Sign-in failed");
        if (cancelled) return;
        router.push(next);
        router.refresh();
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : "Sign-in failed");
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (error) {
    return (
      <div className="rounded-3xl border border-blush-100 bg-white shadow-card p-8 text-center">
        <p className="text-[15px] font-bold text-red-600">{error}</p>
        <Link href="/auth/login" className="mt-4 inline-block text-sm font-bold text-blush-700 hover:underline">
          Back to sign in
        </Link>
      </div>
    );
  }

  return (
    <div className="rounded-3xl border border-blush-100 bg-white shadow-card p-8 text-center">
      <div className="w-10 h-10 border-4 border-blush-200 border-t-blush-600 rounded-full animate-spin mx-auto" />
      <p className="mt-4 text-sm font-semibold text-muted">Completing sign-in…</p>
    </div>
  );
}

export default function AuthCallbackPage() {
  return (
    <div className="min-h-[60vh] grid place-items-center px-4">
      <div className="w-full max-w-md">
        <Suspense
          fallback={
            <div className="rounded-3xl border border-blush-100 bg-white shadow-card p-8 text-center">
              <div className="w-10 h-10 border-4 border-blush-200 border-t-blush-600 rounded-full animate-spin mx-auto" />
            </div>
          }
        >
          <OAuthCallback />
        </Suspense>
      </div>
    </div>
  );
}
