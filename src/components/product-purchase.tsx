"use client";

import { useState } from "react";
import { ShoppingBag, Zap } from "lucide-react";
import { useCart } from "@/components/cart-provider";
import { formatCurrency } from "@/lib/utils";

interface Variant {
  id: string;
  name: string;
  options: Record<string, string> | null;
  priceDelta: number;
  stock: number;
}

interface Props {
  product: {
    id: string;
    slug: string;
    name: string;
    price: number;
    compareAtPrice?: number;
    image?: string;
    stock: number;
  };
  variants: Variant[];
}

export function ProductPurchase({ product, variants }: Props) {
  const { add } = useCart();
  const [selectedOptions, setSelectedOptions] = useState<Record<string, string>>({});
  const [variantId, setVariantId] = useState<string | undefined>(
    variants.length === 1 ? variants[0].id : undefined
  );
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);

  // Option keys shared by variants (e.g. size, color) -> dropdown selectors.
  const optionKeys = Array.from(
    new Set(variants.flatMap((v) => Object.keys(v.options ?? {})))
  );
  const hasOptions = optionKeys.length > 0;

  const selected = hasOptions
    ? variants.find((v) =>
        optionKeys.every((k) => v.options?.[k] === selectedOptions[k])
      )
    : variants.find((v) => v.id === variantId);

  const optionValues = (key: string) =>
    Array.from(
      new Set(
        variants
          .map((v) => v.options?.[key])
          .filter((val): val is string => Boolean(val))
      )
    ).sort((a, b) => (/^\d+$/.test(a) && /^\d+$/.test(b) ? Number(a) - Number(b) : a.localeCompare(b)));

  const chooseOption = (key: string, value: string) => {
    setSelectedOptions((prev) => ({ ...prev, [key]: value }));
  };
  const unitPrice = product.price + (selected?.priceDelta ?? 0);
  const stock = selected ? selected.stock : product.stock;
  const outOfStock = stock <= 0 || (!selected && variants.length > 0 && !variantId);

  const addToCart = () => {
    if (outOfStock) return;
    add({
      productId: product.id,
      variantId: selected?.id,
      slug: product.slug,
      name: product.name,
      price: unitPrice,
      compareAtPrice: product.compareAtPrice,
      image: product.image,
      variantName: selected?.name,
      stock,
      quantity,
    });
    setAdded(true);
    setTimeout(() => setAdded(false), 1500);
  };

  return (
    <div className="mt-8 space-y-5">
      {variants.length > 0 && hasOptions && (
        <div className="grid grid-cols-2 gap-3">
          {optionKeys.map((key) => (
            <div key={key}>
              <label className="block text-[11px] font-bold tracking-[0.18em] text-muted uppercase mb-1.5">
                {key.charAt(0).toUpperCase() + key.slice(1)}
              </label>
              <select
                value={selectedOptions[key] ?? ""}
                onChange={(e) => chooseOption(key, e.target.value)}
                className="w-full rounded-xl border border-blush-200 bg-white px-4 py-3 text-sm font-semibold text-ink outline-none focus:border-blush-400 focus:ring-2 focus:ring-blush-200"
              >
                <option value="">Select {key}</option>
                {optionValues(key).map((val) => {
                  const match = variants.find(
                    (v) =>
                      v.options?.[key] === val &&
                      optionKeys.every(
                        (k) => k === key || !selectedOptions[k] || v.options?.[k] === selectedOptions[k]
                      )
                  );
                  return (
                    <option key={val} value={val} disabled={match ? match.stock <= 0 : false}>
                      {val}
                      {match && match.stock <= 0 ? " — out of stock" : ""}
                    </option>
                  );
                })}
              </select>
            </div>
          ))}
        </div>
      )}

      {variants.length > 0 && !hasOptions && (
        <div>
          <p className="text-[11px] font-bold tracking-[0.18em] text-muted uppercase mb-2.5">
            Options{selected ? ` — ${selected.name}` : ""}
          </p>
          <div className="flex flex-wrap gap-2">
            {variants.map((v) => (
              <button
                key={v.id}
                type="button"
                onClick={() => setVariantId(v.id)}
                disabled={v.stock <= 0}
                className={`px-4 py-2.5 rounded-full text-[12px] font-bold border transition ${
                  variantId === v.id
                    ? "bg-blush-700 text-white border-blush-700"
                    : "bg-white text-[#5c4350] border-blush-200 hover:border-blush-400"
                } disabled:opacity-40 disabled:cursor-not-allowed`}
              >
                {v.name}
                {v.stock <= 0 && " (out)"}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="flex items-center gap-4">
        <div className="flex items-center border border-blush-200 rounded-full bg-white">
          <button
            type="button"
            onClick={() => setQuantity((q) => Math.max(1, q - 1))}
            className="w-10 h-10 grid place-items-center text-lg font-bold text-blush-700"
            aria-label="Decrease quantity"
          >
            −
          </button>
          <span className="w-10 text-center text-sm font-bold">{quantity}</span>
          <button
            type="button"
            onClick={() => setQuantity((q) => Math.min(stock || 20, q + 1))}
            className="w-10 h-10 grid place-items-center text-lg font-bold text-blush-700"
            aria-label="Increase quantity"
          >
            +
          </button>
        </div>
        <span className="text-[12px] text-muted font-semibold">
          {stock > 0 ? `${stock} in stock` : "Out of stock"}
        </span>
      </div>

      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          onClick={addToCart}
          disabled={outOfStock}
          className="inline-flex items-center gap-2 bg-blush-700 hover:bg-blush-800 disabled:bg-muted/40 text-white font-bold text-sm px-8 py-4 rounded-full transition shadow-[0_14px_28px_rgba(192,68,106,0.32)]"
        >
          <ShoppingBag className="w-4 h-4" /> {added ? "Added to cart ✓" : "Add to cart"}
        </button>
        <a
          href={outOfStock ? undefined : `/checkout?buy=${product.id}${selected ? `&variant=${selected.id}` : ""}&qty=${quantity}`}
          className={`inline-flex items-center gap-2 font-bold text-sm px-8 py-4 rounded-full transition ${
            outOfStock
              ? "bg-muted/30 text-muted cursor-not-allowed"
              : "bg-ink hover:bg-plum-900 text-white"
          }`}
        >
          <Zap className="w-4 h-4" /> Buy now
        </a>
      </div>
      <p className="text-[11px] text-muted">Price shown: {formatCurrency(unitPrice)}</p>
    </div>
  );
}
