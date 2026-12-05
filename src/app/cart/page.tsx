"use client";

import Link from "next/link";
import { useCart } from "@/components/cart-provider";
import { formatCurrency } from "@/lib/utils";
import { Trash2, Minus, Plus, ShoppingBag } from "lucide-react";

export default function CartPage() {
  const { lines, subtotal, updateQty, remove, hydrated } = useCart();

  if (!hydrated) {
    return <div className="max-w-4xl mx-auto px-4 py-20 text-center text-muted text-sm">Loading your bag…</div>;
  }

  if (lines.length === 0) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center">
        <ShoppingBag className="w-14 h-14 mx-auto text-blush-300" />
        <h1 className="mt-4 text-2xl font-extrabold text-ink">Your bag is empty</h1>
        <p className="text-sm text-muted mt-2">Beautiful things await — go find your next favourite.</p>
        <Link href="/products" className="inline-block mt-6 bg-blush-700 text-white font-bold text-sm px-8 py-3.5 rounded-full hover:bg-blush-800 transition">
          Start shopping
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <h1 className="text-3xl font-extrabold text-ink">Your bag</h1>
      <p className="text-[13px] text-muted mt-1">{lines.reduce((n, l) => n + l.quantity, 0)} item(s)</p>

      <div className="mt-8 grid lg:grid-cols-[1fr_340px] gap-8 items-start">
        <div className="space-y-4">
          {lines.map((l) => (
            <div key={`${l.productId}-${l.variantId ?? "base"}`} className="bg-white rounded-2xl border border-blush-100 p-4 flex gap-4">
              <Link href={`/products/${l.slug}`} className="w-20 h-24 sm:w-28 sm:h-32 rounded-xl overflow-hidden bg-blush-100 shrink-0">
                {l.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={l.image} alt={l.name} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full grid place-items-center text-3xl">👗</div>
                )}
              </Link>
              <div className="flex-1 min-w-0">
                <Link href={`/products/${l.slug}`} className="font-bold text-[15px] text-ink hover:text-blush-700 line-clamp-2">
                  {l.name}
                </Link>
                {l.variantName && <p className="text-[12px] text-muted mt-0.5">{l.variantName}</p>}
                <p className="text-[13px] font-extrabold text-blush-700 mt-1.5">{formatCurrency(l.price)}</p>
                <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2">
                  <div className="flex items-center border border-blush-200 rounded-full">
                    <button onClick={() => updateQty(l.productId, l.variantId, l.quantity - 1)} className="w-8 h-8 grid place-items-center text-blush-700" aria-label="Decrease"><Minus className="w-3.5 h-3.5" /></button>
                    <span className="w-8 text-center text-[13px] font-bold">{l.quantity}</span>
                    <button onClick={() => updateQty(l.productId, l.variantId, l.quantity + 1)} className="w-8 h-8 grid place-items-center text-blush-700" aria-label="Increase"><Plus className="w-3.5 h-3.5" /></button>
                  </div>
                  <button onClick={() => remove(l.productId, l.variantId)} className="text-muted hover:text-red-500 transition" aria-label="Remove">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <div className="text-right font-extrabold text-ink text-[15px] whitespace-nowrap">
                {formatCurrency(l.price * l.quantity)}
              </div>
            </div>
          ))}
        </div>

        <aside className="bg-white rounded-2xl border border-blush-100 p-6 shadow-soft lg:sticky lg:top-24">
          <h2 className="font-extrabold text-ink">Order summary</h2>
          <div className="mt-4 space-y-2.5 text-[13px]">
            <div className="flex justify-between text-[#5c4350]"><span>Subtotal</span><span className="font-bold">{formatCurrency(subtotal)}</span></div>
            <div className="flex justify-between text-[#5c4350]"><span>Delivery</span><span className="font-bold text-muted">Calculated at checkout</span></div>
          </div>
          <Link
            href="/checkout"
            className="mt-6 block text-center bg-gradient-to-r from-blush-500 to-blush-700 text-white font-bold text-sm px-6 py-4 rounded-full shadow-[0_14px_28px_rgba(192,68,106,0.32)] hover:-translate-y-0.5 transition"
          >
            Proceed to checkout
          </Link>
          <Link href="/products" className="mt-3 block text-center text-[12px] font-bold text-blush-700 hover:underline">
            Continue shopping
          </Link>
        </aside>
      </div>
    </div>
  );
}
