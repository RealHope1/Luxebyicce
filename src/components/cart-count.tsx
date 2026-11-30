"use client";

import { useCart } from "@/components/cart-provider";

export function CartCount() {
  const { count, hydrated } = useCart();
  if (!hydrated || count === 0) return null;
  return (
    <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-white text-blush-700 text-[10px] font-bold grid place-items-center">
      {count > 99 ? "99+" : count}
    </span>
  );
}
