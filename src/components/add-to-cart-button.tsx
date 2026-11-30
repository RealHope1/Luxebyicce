"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ShoppingBag, Check } from "lucide-react";
import { useCart } from "@/components/cart-provider";

interface Props {
  product: {
    id: string;
    slug: string;
    name: string;
    price: number;
    compareAtPrice?: number;
    image?: string;
    stock: number;
    variantId?: string;
    variantName?: string;
  };
  disabled?: boolean;
  className?: string;
  label?: string;
}

export function AddToCartButton({ product, disabled, className, label }: Props) {
  const { add } = useCart();
  const router = useRouter();
  const [added, setAdded] = useState(false);

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => {
        add({
          productId: product.id,
          variantId: product.variantId,
          slug: product.slug,
          name: product.name,
          price: product.price,
          compareAtPrice: product.compareAtPrice,
          image: product.image,
          variantName: product.variantName,
          stock: product.stock,
          quantity: 1,
        });
        setAdded(true);
        setTimeout(() => setAdded(false), 1500);
      }}
      className={
        className ??
        "inline-flex items-center gap-1.5 bg-blush-700 hover:bg-blush-800 disabled:bg-muted/40 disabled:cursor-not-allowed text-white text-[11px] font-bold px-3.5 py-2.5 rounded-full transition shadow-[0_8px_18px_rgba(160,53,92,0.25)]"
      }
    >
      {added ? <Check className="w-3.5 h-3.5" /> : <ShoppingBag className="w-3.5 h-3.5" />}
      {label ?? (added ? "Added" : "Add")}
    </button>
  );
}

export function BuyNowButton({ product }: { product: Props["product"] }) {
  const router = useRouter();
  const { add } = useCart();
  return (
    <button
      type="button"
      onClick={() => {
        add({
          productId: product.id,
          variantId: product.variantId,
          slug: product.slug,
          name: product.name,
          price: product.price,
          compareAtPrice: product.compareAtPrice,
          image: product.image,
          variantName: product.variantName,
          stock: product.stock,
          quantity: 1,
        });
        router.push("/checkout");
      }}
      className="inline-flex items-center gap-1.5 bg-ink hover:bg-plum-900 text-white text-sm font-bold px-6 py-3.5 rounded-full transition"
    >
      Buy now
    </button>
  );
}
