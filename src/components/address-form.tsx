"use client";

import { useState, useTransition } from "react";
import { addAddress } from "@/app/account/addresses/actions";

const inputCls =
  "w-full rounded-xl border border-blush-200 bg-blush-50 px-4 py-2.5 text-sm outline-none focus:border-blush-400 focus:ring-2 focus:ring-blush-200";

export function AddressForm() {
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<{ ok?: boolean; error?: string }>({});

  return (
    <form
      className="space-y-3"
      action={(fd) =>
        startTransition(async () => {
          const res = await addAddress(fd);
          setMessage(res ?? {});
          if (res?.ok) (document.getElementById("addr-form") as HTMLFormElement)?.reset();
        })
      }
      id="addr-form"
    >
      <input name="label" required placeholder="Label (e.g. Home, Office)" className={inputCls} />
      <textarea name="address" required rows={2} placeholder="Street address" className={inputCls} />
      <div className="grid grid-cols-2 gap-3">
        <input name="city" required placeholder="City / town" className={inputCls} />
        <input name="region" required placeholder="Region" className={inputCls} />
      </div>
      <label className="flex items-center gap-2 text-[12px] font-semibold text-[#5c4350]">
        <input type="checkbox" name="isDefault" className="accent-blush-600" /> Set as default
      </label>
      {message.error && <p className="text-[12px] text-red-600 font-semibold">{message.error}</p>}
      {message.ok && <p className="text-[12px] text-green-700 font-semibold">Address saved.</p>}
      <button disabled={pending} className="w-full bg-blush-700 hover:bg-blush-800 disabled:opacity-50 text-white font-bold text-sm py-3 rounded-full transition">
        {pending ? "Saving…" : "Save address"}
      </button>
    </form>
  );
}
