"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { BadgeCheck, Loader2 } from "lucide-react";

export function VerifiedView() {
  const router = useRouter();
  const params = useSearchParams();
  const rawNext = params.get("next") ?? "/account";
  const next = rawNext.startsWith("/") && !rawNext.startsWith("//") ? rawNext : "/account";
  const [countdown, setCountdown] = useState(3);

  useEffect(() => {
    if (countdown <= 0) {
      router.push(next);
      router.refresh();
      return;
    }
    const t = setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [countdown, next, router]);

  return (
    <div className="bg-white rounded-3xl border border-blush-100 shadow-card p-10 text-center">
      <div className="relative w-20 h-20 mx-auto">
        <span className="absolute inset-0 rounded-full bg-green-100 animate-ping opacity-60" />
        <div className="relative w-20 h-20 rounded-full bg-gradient-to-br from-green-400 to-green-600 grid place-items-center shadow-lg">
          <BadgeCheck className="w-10 h-10 text-white" />
        </div>
      </div>
      <h1 className="mt-6 text-2xl font-extrabold text-ink">You&apos;re verified</h1>
      <p className="mt-2 text-[13px] text-muted">
        Your email has been confirmed and you&apos;re signed in. Taking you to your account
        {countdown > 0 ? ` in ${countdown}s…` : "…"}
      </p>
      <div className="mt-6 flex items-center justify-center gap-2 text-[12px] font-bold text-muted">
        <Loader2 className="w-3.5 h-3.5 animate-spin" /> Redirecting…
      </div>
      <Link
        href={next}
        className="mt-6 inline-flex items-center justify-center w-full bg-gradient-to-r from-blush-500 to-blush-700 text-white font-bold text-sm py-3.5 rounded-full hover:opacity-95 transition"
      >
        Continue now
      </Link>
    </div>
  );
}
