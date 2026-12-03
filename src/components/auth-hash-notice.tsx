"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, CheckCircle2, Loader2, X } from "lucide-react";

// Supabase email links redirect back with auth results in the URL hash
// (e.g. #error_code=otp_expired or #access_token=...). Surface errors,
// and automatically exchange a successful token for an app session.
export function AuthHashNotice() {
  const router = useRouter();
  const [notice, setNotice] = useState<{ kind: "error" | "success" | "loading"; text: string } | null>(null);

  useEffect(() => {
    const raw = window.location.hash.replace(/^#/, "");
    if (!raw) return;
    const params = new URLSearchParams(raw);
    const searchParams = new URLSearchParams(window.location.search);
    const rawNext = searchParams.get("next") ?? "";
    const next = rawNext.startsWith("/") && !rawNext.startsWith("//") ? rawNext : null;
    const errorCode = params.get("error_code") ?? params.get("error");
    const description = params.get("error_description");
    const accessToken = params.get("access_token");

    window.history.replaceState(null, "", window.location.pathname + window.location.search);

    if (errorCode) {
      queueMicrotask(() =>
        setNotice({
          kind: "error",
          text:
            description ||
            "That email link is invalid or has expired. Please request a new one.",
        })
      );
      return;
    }

    if (!accessToken) return;

    // Successful email confirmation / magic link — sign the user in.
    queueMicrotask(() =>
      setNotice({ kind: "loading", text: "Email verified — signing you in…" })
    );
    fetch("/api/auth/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        accessToken,
        scope: window.location.pathname.startsWith("/admin") ? "admin" : "customer",
      }),
    })
      .then(async (res) => {
        if (!res.ok) {
          const body = await res.json().catch(() => ({}));
          throw new Error(body.error ?? "Sign-in failed");
        }
        setNotice({ kind: "success", text: "You're signed in — redirecting…" });
        if (window.location.pathname === "/auth/verified") {
          // Already on the success page — it handles the countdown redirect.
          router.refresh();
        } else {
          router.push(
            next ?? (window.location.pathname.startsWith("/admin") ? "/admin" : "/account")
          );
          router.refresh();
        }
      })
      .catch((err) => {
        setNotice({
          kind: "error",
          text: err instanceof Error ? err.message : "Could not complete sign-in.",
        });
      });
  }, [router]);

  if (!notice) return null;

  const styles = {
    error: "bg-red-50/95 border-red-200 text-red-800",
    success: "bg-green-50/95 border-green-200 text-green-800",
    loading: "bg-blush-50/95 border-blush-200 text-blush-800",
  }[notice.kind];

  return (
    <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 w-[calc(100%-2rem)] max-w-md">
      <div className={`flex items-start gap-3 rounded-2xl border px-4 py-3.5 shadow-card backdrop-blur ${styles}`}>
        {notice.kind === "error" ? (
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
        ) : notice.kind === "loading" ? (
          <Loader2 className="w-5 h-5 shrink-0 mt-0.5 animate-spin" />
        ) : (
          <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
        )}
        <p className="text-[13px] font-semibold flex-1">{notice.text}</p>
        {notice.kind === "error" && (
          <Link
            href="/auth/login"
            className="shrink-0 text-[12px] font-bold underline underline-offset-2"
          >
            Sign in
          </Link>
        )}
        <button
          onClick={() => setNotice(null)}
          className="shrink-0 opacity-60 hover:opacity-100"
          aria-label="Dismiss"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
