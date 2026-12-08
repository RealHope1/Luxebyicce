"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { queueCampaignAction, processCampaignAction, cancelCampaignAction } from "@/app/admin/(dashboard)/ads/actions";
import { Send, XCircle, Loader2 } from "lucide-react";

export function CampaignActions({
  campaignId,
  status,
  pendingCount,
}: {
  campaignId: string;
  status: string;
  pendingCount: number;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState("");

  const run = (fn: () => Promise<{ ok?: boolean; error?: string; processed?: number; remaining?: number } | undefined>) =>
    startTransition(async () => {
      setMessage("");
      const res = await fn();
      if (res?.error) setMessage(res.error);
      else if (res && "processed" in res) setMessage(`Processed ${res.processed} · ${res.remaining} remaining`);
      else setMessage("Done");
      router.refresh();
    });

  const canQueue = status === "DRAFT" || status === "SCHEDULED";
  const canProcess = status === "SENDING" || status === "SCHEDULED";
  const canCancel = ["DRAFT", "SCHEDULED", "SENDING"].includes(status);

  return (
    <div className="flex flex-wrap items-center gap-2">
      {canQueue && (
        <button
          onClick={() => run(() => queueCampaignAction(campaignId))}
          disabled={pending}
          className="inline-flex items-center gap-1.5 text-[12px] font-bold text-white bg-plum-900 px-4 py-2 rounded-full hover:opacity-90 disabled:opacity-50 transition"
        >
          {pending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
          Queue messages{pendingCount > 0 ? ` (${pendingCount} pending)` : ""}
        </button>
      )}
      {canProcess && (
        <button
          onClick={() => run(() => processCampaignAction(campaignId, 40))}
          disabled={pending}
          className="inline-flex items-center gap-1.5 text-[12px] font-bold text-white bg-blush-700 px-4 py-2 rounded-full hover:bg-blush-800 disabled:opacity-50 transition"
        >
          {pending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
          {status === "SCHEDULED" ? "Start sending" : "Send next batch"}
        </button>
      )}
      {canCancel && (
        <button
          onClick={() => run(() => cancelCampaignAction(campaignId))}
          disabled={pending}
          className="inline-flex items-center gap-1.5 text-[12px] font-bold text-red-600 bg-red-50 px-4 py-2 rounded-full hover:bg-red-100 disabled:opacity-50 transition"
        >
          <XCircle className="w-3.5 h-3.5" /> Cancel
        </button>
      )}
      {message && <span className="text-[11.5px] font-semibold text-muted">{message}</span>}
    </div>
  );
}
