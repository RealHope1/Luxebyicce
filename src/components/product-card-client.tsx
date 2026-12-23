"use client";

import { useCallback, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Eye, Truck } from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import { AddToCartButton } from "@/components/add-to-cart-button";

export interface ProductCardData {
  id: string;
  slug: string;
  name: string;
  description?: string | null;
  categoryName: string;
  price: number;
  compareAtPrice?: number | null;
  image?: string;
  stock: number;
  isNewArrival?: boolean;
}

const PANEL_W = 280;
const PANEL_H = 380;

export function ProductCardClient({ product, index = 0 }: { product: ProductCardData; index?: number }) {
  const articleRef = useRef<HTMLElement>(null);
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);
  const raf = useRef(0);

  const price = product.price;
  const compareAt = product.compareAtPrice ?? null;
  const discount = compareAt && compareAt > price ? Math.round((1 - price / compareAt) * 100) : 0;
  const outOfStock = product.stock <= 0;

  const onMove = useCallback((e: React.PointerEvent) => {
    if (e.pointerType === "touch") return;
    cancelAnimationFrame(raf.current);
    raf.current = requestAnimationFrame(() => {
      const el = articleRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      // Only show the quick view when hovering the card itself.
      const inside =
        e.clientX >= rect.left && e.clientX <= rect.right &&
        e.clientY >= rect.top && e.clientY <= rect.bottom;
      if (!inside) { setPos(null); return; }
      let x = e.clientX + 24;
      let y = e.clientY - PANEL_H / 2;
      if (x + PANEL_W > window.innerWidth - 12) x = e.clientX - PANEL_W - 24;
      y = Math.max(12, Math.min(y, window.innerHeight - PANEL_H - 12));
      setPos({ x, y });
    });
  }, []);

  const hide = useCallback(() => setPos(null), []);

  return (
    <article
      ref={articleRef}
      onPointerMove={onMove}
      onMouseLeave={hide}
      className="group relative bg-white rounded-2xl border border-blush-100 overflow-hidden shadow-soft hover:shadow-card hover:-translate-y-1.5 hover:border-blush-200 transition-all duration-300 flex flex-col animate-fade-up"
      style={{ animationDelay: `${Math.min(index, 8) * 60}ms` }}
    >
      <Link href={`/products/${product.slug}`} className="relative block aspect-[4/5] bg-blush-100 overflow-hidden">
        {product.image ? (
          <Image
            src={product.image}
            alt={product.name}
            fill
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
            className="object-cover transition-transform duration-700 ease-out group-hover:scale-110"
          />
        ) : (
          <div className="w-full h-full grid place-items-center text-7xl">👗</div>
        )}
        {discount > 0 && (
          <span className="absolute top-3 left-3 bg-gradient-to-r from-blush-600 to-plum-700 text-white text-[10px] font-extrabold px-2.5 py-1 rounded-full shadow-md animate-fade-in tracking-wide">
            SALE −{discount}%
          </span>
        )}
        {product.isNewArrival && (
          <span className="absolute top-3 right-3 bg-plum-900/85 text-white text-[10px] font-bold px-2.5 py-1 rounded-full backdrop-blur animate-fade-in">
            NEW
          </span>
        )}
        {outOfStock && (
          <span className="absolute inset-x-0 bottom-0 bg-ink/70 backdrop-blur text-white text-[10px] font-bold text-center py-1.5 tracking-widest uppercase">
            Sold out
          </span>
        )}
        {/* Quick-view hint */}
        <span className="absolute inset-x-3 bottom-3 translate-y-3 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 transition-all duration-300">
          <span className="flex items-center justify-center gap-1.5 bg-white/95 backdrop-blur text-ink text-[11px] font-bold py-2 rounded-full shadow-card">
            <Eye className="w-3.5 h-3.5 text-blush-600" /> Quick view
          </span>
        </span>
      </Link>

      <div className="p-4 flex flex-col flex-1">
        <p className="text-[9.5px] font-bold tracking-[0.18em] text-blush-600 uppercase">
          {product.categoryName}
        </p>
        <Link href={`/products/${product.slug}`}>
          <h3 className="mt-1 text-[15px] font-bold text-ink leading-snug line-clamp-2 group-hover:text-blush-700 transition">
            {product.name}
          </h3>
        </Link>
        {product.description && (
          <p className="mt-1 text-[11px] text-muted line-clamp-1">{product.description}</p>
        )}
        <div className="mt-auto pt-3 flex items-end justify-between gap-2">
          <div>
            <span className="text-[15px] font-extrabold text-blush-700">
              {formatCurrency(price)}
            </span>
            {compareAt && compareAt > price && (
              <>
                <span className="block text-[11px] text-muted line-through">
                  {formatCurrency(compareAt)}
                </span>
                <span className="block text-[10px] font-bold text-green-600">
                  You save {formatCurrency(compareAt - price)}
                </span>
              </>
            )}
          </div>
          <AddToCartButton
            product={{
              id: product.id,
              slug: product.slug,
              name: product.name,
              price,
              compareAtPrice: compareAt ?? undefined,
              image: product.image,
              stock: product.stock,
            }}
            disabled={outOfStock}
          />
        </div>
      </div>

      {/* Floating quick-view panel — follows the cursor on desktop */}
      {pos && (
        <div
          className="fixed z-[70] pointer-events-none hidden md:block"
          style={{ left: pos.x, top: pos.y, width: PANEL_W }}
        >
          <div className="bg-white rounded-2xl shadow-lift border border-blush-100 overflow-hidden animate-fade-in">
            <div className="aspect-[4/3] bg-blush-100">
              {product.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={product.image} alt={product.name} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full grid place-items-center text-5xl">👗</div>
              )}
            </div>
            <div className="p-4">
              <p className="text-[9px] font-bold tracking-[0.18em] text-blush-600 uppercase">{product.categoryName}</p>
              <p className="mt-0.5 text-[13px] font-bold text-ink line-clamp-1">{product.name}</p>
              <p className="mt-1.5 text-[11.5px] text-muted line-clamp-3 leading-relaxed min-h-[3.4em]">
                {product.description || "Premium quality, crafted for everyday luxury."}
              </p>
              <div className="mt-3 flex items-center justify-between">
                <div>
                  <span className="text-[14px] font-extrabold text-blush-700">{formatCurrency(price)}</span>
                  {compareAt && compareAt > price && (
                    <span className="ml-1.5 text-[10.5px] text-muted line-through">{formatCurrency(compareAt)}</span>
                  )}
                  {discount > 0 && (
                    <span className="ml-1.5 text-[10px] font-extrabold text-blush-600">−{discount}%</span>
                  )}
                </div>
                <Link
                  href={`/products/${product.slug}`}
                  className="text-[11px] font-bold text-blush-700 bg-blush-50 px-3 py-1.5 rounded-full hover:bg-blush-100 transition"
                >
                  View details
                </Link>
              </div>
              <p className="mt-2 flex items-center gap-1 text-[10px] text-muted">
                <Truck className="w-3 h-3 text-blush-500" /> Free delivery on qualifying orders
              </p>
            </div>
          </div>
        </div>
      )}
    </article>
  );
}
