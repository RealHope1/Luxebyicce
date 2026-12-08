"use client";

import { useMemo, useState, useTransition } from "react";
import { createAdCampaign } from "@/app/admin/(dashboard)/ads/actions";
import { formatCurrency } from "@/lib/utils";
import { CheckCheck, Send, CalendarClock, AlertCircle } from "lucide-react";

export interface BuilderProduct {
  id: string;
  name: string;
  category: string;
  price: number;
  compareAtPrice: number | null;
  discountPct: number;
  imageUrl: string | null;
  url: string;
  adCopy: string;
}

interface Props {
  products: BuilderProduct[];
  subscriberCount: number;
  filters: { categorySlug: string; promoOnly: boolean; newArrivalsOnly: boolean; search: string };
  whatsappConfigured: boolean;
}

const inputCls =
  "w-full rounded-xl border border-blush-200 bg-blush-50 px-4 py-2.5 text-sm outline-none focus:border-blush-400 focus:ring-2 focus:ring-blush-200";

export function CampaignBuilder({ products, subscriberCount, filters, whatsappConfigured }: Props) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [previewId, setPreviewId] = useState<string | null>(products[0]?.id ?? null);
  const [mode, setMode] = useState<"all" | "pick">("all");

  const preview = useMemo(() => products.find((p) => p.id === previewId) ?? products[0], [products, previewId]);
  const allSelected = selected.size === products.length && products.length > 0;

  const toggle = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const toggleAll = () =>
    setSelected(allSelected ? new Set() : new Set(products.map((p) => p.id)));

  function submit(formData: FormData) {
    setError("");
    if (mode === "pick" && selected.size === 0) {
      setError("Select at least one product, or switch to 'All matching products'.");
      return;
    }
    if (mode === "pick") {
      formData.set("productIds", Array.from(selected).join(","));
    } else {
      formData.delete("productIds");
    }
    startTransition(async () => {
      const res = await createAdCampaign(formData);
      if (res?.error) setError(res.error);
    });
  }

  return (
    <form action={submit} className="space-y-6">
      {/* Campaign settings */}
      <section className="bg-white rounded-2xl border border-blush-100 p-6">
        <h3 className="font-extrabold text-ink mb-4">Campaign settings</h3>
        <div className="grid sm:grid-cols-2 gap-4">
          <label className="block sm:col-span-2">
            <span className="block text-[11px] font-bold tracking-wide text-muted uppercase mb-1.5">Campaign name *</span>
            <input name="name" required placeholder="e.g. Christmas Mega Sale — all products" className={inputCls} />
          </label>
          <label className="block sm:col-span-2">
            <span className="block text-[11px] font-bold tracking-wide text-muted uppercase mb-1.5">Headline (optional)</span>
            <input name="headline" placeholder="🔥 LUXEBYICCE CHRISTMAS PROMO IS LIVE!" className={inputCls} />
          </label>
          <label className="block sm:col-span-2">
            <span className="block text-[11px] font-bold tracking-wide text-muted uppercase mb-1.5">Intro broadcast message (optional)</span>
            <textarea name="intro" rows={4} placeholder="Leave empty for the default promo intro…" className={inputCls} />
            <span className="block text-[10.5px] text-muted mt-1">Sent once per subscriber before the product cards.</span>
          </label>
          <label className="block">
            <span className="block text-[11px] font-bold tracking-wide text-muted uppercase mb-1.5">Schedule for (optional)</span>
            <input name="scheduleAt" type="datetime-local" className={inputCls} />
          </label>
          <div className="flex items-end gap-3 pb-1">
            <p className="text-[11.5px] text-muted">Pick a time to schedule, or use the buttons below.</p>
          </div>
        </div>
        {/* Filter fields carried through to the action */}
        <input type="hidden" name="categorySlug" value={filters.categorySlug} />
        <input type="hidden" name="promoOnly" value={filters.promoOnly ? "on" : ""} />
        <input type="hidden" name="newArrivalsOnly" value={filters.newArrivalsOnly ? "on" : ""} />
        <input type="hidden" name="search" value={filters.search} />
      </section>

      {/* Product selection */}
      <section className="bg-white rounded-2xl border border-blush-100 p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h3 className="font-extrabold text-ink">Products ({products.length} available)</h3>
            <p className="text-[11.5px] text-muted">Only in-stock products are advertised. Prices and images come straight from your catalogue.</p>
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={() => setMode("all")} className={`text-[11.5px] font-bold px-3.5 py-1.5 rounded-full border transition ${mode === "all" ? "bg-blush-700 text-white border-blush-700" : "border-blush-200 text-[#5c4350]"}`}>
              All matching
            </button>
            <button type="button" onClick={() => setMode("pick")} className={`text-[11.5px] font-bold px-3.5 py-1.5 rounded-full border transition ${mode === "pick" ? "bg-blush-700 text-white border-blush-700" : "border-blush-200 text-[#5c4350]"}`}>
              Pick products
            </button>
          </div>
        </div>

        {mode === "pick" && (
          <label className="flex items-center gap-2 text-[12px] font-bold text-[#5c4350] mb-3 cursor-pointer">
            <input type="checkbox" checked={allSelected} onChange={toggleAll} className="accent-blush-600" />
            Select all {products.length} products
          </label>
        )}

        <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-3">
          {products.map((p) => {
            const checked = mode === "all" || selected.has(p.id);
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => { setPreviewId(p.id); if (mode === "pick") toggle(p.id); }}
                className={`text-left rounded-2xl border p-3 transition ${previewId === p.id ? "border-blush-500 ring-2 ring-blush-200" : "border-blush-100 hover:border-blush-300"} ${mode === "pick" && !checked ? "opacity-50" : ""}`}
              >
                <div className="flex gap-3">
                  <div className="w-16 h-16 rounded-xl bg-blush-50 overflow-hidden shrink-0">
                    {p.imageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={p.imageUrl} alt={p.name} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full grid place-items-center text-xl">🛍️</div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-[12px] font-bold text-ink line-clamp-2">{p.name}</p>
                    <p className="text-[10px] font-bold tracking-wide text-blush-600 uppercase mt-0.5">{p.category}</p>
                    <p className="text-[12px] font-extrabold text-blush-700 mt-1">
                      {formatCurrency(p.price)}
                      {p.compareAtPrice && p.compareAtPrice > p.price && (
                        <span className="ml-1.5 text-[10px] font-semibold text-muted line-through">{formatCurrency(p.compareAtPrice)}</span>
                      )}
                      {p.discountPct > 0 && <span className="ml-1.5 text-[10px] text-emerald-600">-{p.discountPct}%</span>}
                    </p>
                  </div>
                  {mode === "pick" && (
                    <span className={`w-5 h-5 rounded-md border grid place-items-center shrink-0 ${checked ? "bg-blush-700 border-blush-700 text-white" : "border-blush-200"}`}>
                      {checked && "✓"}
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* WhatsApp preview */}
      {preview && (
        <section className="bg-white rounded-2xl border border-blush-100 p-6">
          <h3 className="font-extrabold text-ink mb-1">WhatsApp preview</h3>
          <p className="text-[11.5px] text-muted mb-4">This is what each subscriber receives per product — image card, promo copy and a SHOP NOW button.</p>
          <div className="max-w-sm mx-auto">
            <div className="rounded-2xl bg-[#efeae2] p-3 shadow-inner">
              <div className="bg-white rounded-xl overflow-hidden shadow-sm">
                <div className="aspect-[16/10] bg-blush-100">
                  {preview.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={preview.imageUrl} alt={preview.name} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full grid place-items-center text-5xl">🛍️</div>
                  )}
                </div>
                <div className="p-3.5">
                  <p className="text-[11.5px] leading-relaxed text-[#111b21] whitespace-pre-line">{preview.adCopy}</p>
                  <div className="mt-3 rounded-lg bg-[#008069] text-white text-center text-[12px] font-bold py-2">
                    🛍️ SHOP NOW
                  </div>
                  <p className="mt-2 text-[10px] text-[#667781] truncate">{preview.url}</p>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Audience + submit */}
      <section className="bg-white rounded-2xl border border-blush-100 p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="text-[13px] text-[#5c4350]">
            <span className="font-extrabold text-ink">{subscriberCount}</span> opted-in WhatsApp subscribers will receive this campaign.
            {!whatsappConfigured && (
              <p className="mt-1 text-[11.5px] text-amber-600 font-semibold flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5" /> WhatsApp API credentials are not configured — messages will fail until WHATSAPP_ACCESS_TOKEN and WHATSAPP_PHONE_NUMBER_ID are set.
              </p>
            )}
          </div>
          <div className="flex gap-2">
            <button
              type="submit"
              name="sendNow"
              value="on"
              disabled={pending || products.length === 0}
              className="inline-flex items-center gap-1.5 bg-blush-700 hover:bg-blush-800 disabled:opacity-50 text-white text-[12px] font-bold px-5 py-2.5 rounded-full transition"
            >
              <Send className="w-3.5 h-3.5" /> {pending ? "Working…" : "Send now"}
            </button>
            <button
              type="submit"
              disabled={pending || products.length === 0}
              className="inline-flex items-center gap-1.5 bg-ink hover:bg-plum-900 disabled:opacity-50 text-white text-[12px] font-bold px-5 py-2.5 rounded-full transition"
            >
              <CalendarClock className="w-3.5 h-3.5" /> {pending ? "Working…" : "Schedule campaign"}
            </button>
          </div>
        </div>
        {error && <p className="mt-3 text-[12.5px] text-red-600 font-semibold flex items-center gap-1.5"><AlertCircle className="w-4 h-4" /> {error}</p>}
        <p className="mt-3 text-[11px] text-muted flex items-center gap-1.5">
          <CheckCheck className="w-3.5 h-3.5" /> Scheduled campaigns activate automatically via the cron worker. Products already queued in another unfinished campaign are skipped to prevent duplicate ads.
        </p>
      </section>
    </form>
  );
}
