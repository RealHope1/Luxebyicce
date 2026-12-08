"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  addSubscriberAction,
  importSubscribersAction,
  toggleSubscriberAction,
  deleteSubscriberAction,
} from "@/app/admin/(dashboard)/ads/actions";
import { UserPlus, Upload, Trash2, Loader2 } from "lucide-react";

interface Subscriber {
  id: string;
  phone: string;
  name: string | null;
  optedIn: boolean;
  source: string | null;
  createdAt: string;
}

export function SubscriberManager({ subscribers }: { subscribers: Subscriber[] }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState("");
  const [showImport, setShowImport] = useState(false);

  const run = (fn: () => Promise<{ ok?: boolean; error?: string; added?: number; skipped?: number } | undefined>) =>
    startTransition(async () => {
      setMessage("");
      const res = await fn();
      if (res?.error) setMessage(res.error);
      else if (res && "added" in res) setMessage(`Imported ${res.added} · skipped ${res.skipped}`);
      else setMessage("Saved");
      router.refresh();
    });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <form
          className="flex flex-wrap items-center gap-2"
          action={(fd) => run(() => addSubscriberAction(fd))}
        >
          <input name="phone" required placeholder="024 123 4567" className="rounded-full border border-blush-200 bg-blush-50 px-4 py-2 text-[12.5px] outline-none focus:border-blush-400 w-40" />
          <input name="name" placeholder="Name (optional)" className="rounded-full border border-blush-200 bg-blush-50 px-4 py-2 text-[12.5px] outline-none focus:border-blush-400 w-36" />
          <button disabled={pending} className="inline-flex items-center gap-1.5 text-[12px] font-bold text-white bg-blush-700 px-4 py-2 rounded-full hover:bg-blush-800 disabled:opacity-50 transition">
            {pending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <UserPlus className="w-3.5 h-3.5" />} Add subscriber
          </button>
        </form>
        <button
          onClick={() => setShowImport((v) => !v)}
          className="inline-flex items-center gap-1.5 text-[12px] font-bold text-[#5c4350] bg-white border border-blush-200 px-4 py-2 rounded-full hover:border-blush-400 transition"
        >
          <Upload className="w-3.5 h-3.5" /> Import list
        </button>
      </div>

      {showImport && (
        <form
          className="bg-blush-50/60 rounded-2xl border border-blush-100 p-4 space-y-2"
          action={(fd) => run(() => importSubscribersAction(fd))}
        >
          <textarea name="phones" rows={4} placeholder={"Paste phone numbers — one per line or comma separated:\n0241234567\n+233 55 123 4567"} className="w-full rounded-xl border border-blush-200 bg-white px-4 py-2.5 text-[12.5px] outline-none focus:border-blush-400 font-mono" />
          <button disabled={pending} className="text-[12px] font-bold text-white bg-plum-900 px-4 py-2 rounded-full hover:opacity-90 disabled:opacity-50 transition">
            {pending ? "Importing…" : "Import subscribers"}
          </button>
        </form>
      )}

      {message && <p className="text-[12px] font-semibold text-blush-700">{message}</p>}

      <div className="overflow-x-auto bg-white rounded-2xl border border-blush-100">
        <table className="w-full text-[13px]">
          <thead>
            <tr className="text-left text-[11px] font-bold tracking-wide text-muted uppercase border-b border-blush-100">
              <th className="p-3">Phone</th>
              <th className="p-3">Name</th>
              <th className="p-3">Status</th>
              <th className="p-3">Source</th>
              <th className="p-3">Joined</th>
              <th className="p-3"></th>
            </tr>
          </thead>
          <tbody>
            {subscribers.map((s) => (
              <tr key={s.id} className="border-b border-blush-50 last:border-0">
                <td className="p-3 font-bold text-ink">{s.phone}</td>
                <td className="p-3 text-[#5c4350]">{s.name ?? "—"}</td>
                <td className="p-3">
                  <button
                    onClick={() => run(() => toggleSubscriberAction(s.id, !s.optedIn))}
                    disabled={pending}
                    className={`text-[10.5px] font-bold px-2.5 py-1 rounded-full transition ${s.optedIn ? "bg-emerald-50 text-emerald-700 hover:bg-emerald-100" : "bg-muted/20 text-muted hover:bg-muted/30"}`}
                  >
                    {s.optedIn ? "Opted in" : "Opted out"}
                  </button>
                </td>
                <td className="p-3 text-muted text-[12px]">{s.source ?? "—"}</td>
                <td className="p-3 text-muted text-[12px]">{new Date(s.createdAt).toLocaleDateString("en-GH")}</td>
                <td className="p-3">
                  <button
                    onClick={() => run(() => deleteSubscriberAction(s.id))}
                    disabled={pending}
                    className="text-red-500 hover:text-red-700 transition"
                    aria-label="Remove subscriber"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </td>
              </tr>
            ))}
            {subscribers.length === 0 && (
              <tr><td colSpan={6} className="p-8 text-center text-[13px] text-muted">No subscribers yet — add numbers manually, import a list, or collect opt-ins via WhatsApp (customers who message you are auto-added).</td></tr>
            )}
          </tbody>
        </table>
      </div>
      <p className="text-[11px] text-muted">
        WhatsApp opt-out keywords (STOP, UNSUBSCRIBE, END) sent by subscribers are handled automatically by the webhook at <code>/api/webhooks/whatsapp</code>.
      </p>
    </div>
  );
}
