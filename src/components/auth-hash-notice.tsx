"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AlertCircle, CheckCircle2, X } from "lucide-react";

// Supabase email links redirect back with auth results in the URL hash
// (e.g. #error_code=otp_expired&error_description=...). Surface them
// instead of failing silently, then strip the hash.
export function AuthHashNotice() {
  const [notice, setNotice] = useState<{ kind: "error" | "success"; text: string } | null>(null);

  useEffect(() => {
    const raw = window.location.hash.replace(/^#/, "");
    if (!raw) return;
    const params = new URLSearchParams(raw);
    const errorCode = params.get("error_code") ?? params.get("error");
    const description = params.get("error_description");

    let noticeToShow: { kind: "error" | "success"; text: string } | null = null;
    if (errorCode) {
      noticeToShow = {
        kind: "error",
        text:
          description ||
          "That email link is invalid or has expired. Please request a new one.",
      };
    } else if (params.get("access_token")) {
      noticeToShow = {
        kind: "success",
        text: "Email confirmed — you can now sign in with your password.",
      };
    } else {
      return;
    }

    window.history.replaceState(null, "", window.location.pathname + window.location.search);
    queueMicrotask(() => setNotice(noticeToShow));
  }, []);

  if (!notice) return null;

  return (
    <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 w-[calc(100%-2rem)] max-w-md">
      <div
        className={`flex items-start gap-3 rounded-2xl border px-4 py-3.5 shadow-card backdrop-blur ${
          notice.kind === "error"
            ? "bg-red-50/95 border-red-200 text-red-800"
            : "bg-green-50/95 border-green-200 text-green-800"
        }`}
      >
        {notice.kind === "error" ? (
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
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
