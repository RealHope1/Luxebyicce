"use client";

import { useRef, useState } from "react";
import { UploadCloud } from "lucide-react";

export function ImageUploadField({ defaultUrl }: { defaultUrl?: string }) {
  const [url, setUrl] = useState(defaultUrl ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  async function upload(file: File) {
    setBusy(true); setError("");
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Upload failed");
      setUrl(data.url);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <input type="hidden" name="imageUrl" value={url} />
      <div className="flex gap-3 items-start">
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={busy}
          className="inline-flex items-center gap-2 border-2 border-dashed border-blush-200 rounded-xl px-4 py-3 text-[12px] font-bold text-blush-700 hover:border-blush-400 transition disabled:opacity-50"
        >
          <UploadCloud className="w-4 h-4" /> {busy ? "Uploading…" : "Upload image"}
        </button>
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/avif"
          className="hidden"
          onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])}
        />
        {url && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={url} alt="Preview" className="w-14 h-14 rounded-lg object-cover border border-blush-100" />
        )}
      </div>
      {error && <p className="mt-1.5 text-[11px] text-amber-600 font-semibold">{error}</p>}
      <input
        value={url}
        onChange={(e) => setUrl(e.target.value)}
        placeholder="…or paste image URL"
        className="mt-2 w-full rounded-xl border border-blush-200 bg-blush-50 px-4 py-2.5 text-sm outline-none focus:border-blush-400"
      />
    </div>
  );
}
