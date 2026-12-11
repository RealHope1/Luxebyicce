import Link from "next/link";
import Image from "next/image";
import { Search, ShoppingBag, User, Menu } from "lucide-react";
import type { BusinessSettings } from "@/lib/business";
import { CartCount } from "@/components/cart-count";

export function SiteHeader({ settings }: { settings: BusinessSettings }) {
  return (
    <header className="sticky top-0 z-40 bg-white/90 backdrop-blur border-b border-blush-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-4">
          <Link href="/" className="flex items-center gap-2.5 shrink-0">
            <Image
              src="/logo.jpeg"
              alt={settings.storeName}
              width={40}
              height={40}
              className="w-10 h-10 rounded-2xl object-cover shadow-[0_8px_18px_rgba(192,68,106,0.35)]"
              priority
            />
            <span className="leading-tight">
              <span className="block text-[15px] font-extrabold tracking-[0.14em] text-ink">
                {settings.storeName.toUpperCase()}
              </span>
              <span className="block text-[8px] font-semibold tracking-[0.22em] text-blush-600">
                {settings.tagline}
              </span>
            </span>
          </Link>

          <form action="/products" className="hidden md:flex flex-1 max-w-md">
            <div className="relative w-full">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted" />
              <input
                name="q"
                type="search"
                placeholder="Search bags, shoes, slippers..."
                className="w-full rounded-full border border-blush-200 bg-blush-50 pl-10 pr-4 py-2.5 text-sm outline-none focus:border-blush-400 focus:ring-2 focus:ring-blush-200"
              />
            </div>
          </form>

          <nav className="flex items-center gap-1 sm:gap-2">
            <Link
              href="/products"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-[12.5px] font-semibold text-[#5c4350] hover:text-blush-700 hover:bg-blush-100 transition"
            >
              <Menu className="w-4 h-4" /> Shop
            </Link>
            <Link
              href="/track-order"
              className="hidden lg:inline-flex items-center px-3 py-2 rounded-full text-[12.5px] font-semibold text-[#5c4350] hover:text-blush-700 hover:bg-blush-100 transition"
            >
              Track order
            </Link>
            <Link
              href="/account"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-[12.5px] font-semibold text-[#5c4350] hover:text-blush-700 hover:bg-blush-100 transition"
              aria-label="Account"
            >
              <User className="w-4 h-4" />
              <span className="hidden sm:inline">Account</span>
            </Link>
            <Link
              href="/cart"
              className="relative inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-[12.5px] font-semibold text-white bg-blush-700 hover:bg-blush-800 transition shadow-[0_10px_22px_rgba(160,53,92,0.28)]"
              aria-label="Cart"
            >
              <ShoppingBag className="w-4 h-4" />
              <span className="hidden sm:inline">Cart</span>
              <CartCount />
            </Link>
          </nav>
        </div>

        <form action="/products" className="md:hidden pb-3">
          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted" />
            <input
              name="q"
              type="search"
              placeholder="Search products..."
              className="w-full rounded-full border border-blush-200 bg-blush-50 pl-10 pr-4 py-2 text-base outline-none focus:border-blush-400"
            />
          </div>
        </form>

        {/* Mobile quick-nav — horizontally scrollable */}
        <nav className="md:hidden -mx-4 px-4 pb-2.5 flex gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {[
            { href: "/products", label: "Shop all" },
            { href: "/products?category=new-arrivals", label: "New arrivals" },
            { href: "/products?category=special-offers", label: "Special offers" },
            { href: "/products?category=heels", label: "Heels" },
            { href: "/products?category=handbags", label: "Handbags" },
            { href: "/track-order", label: "Track order" },
          ].map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className="shrink-0 px-3.5 py-1.5 rounded-full text-[12px] font-bold text-[#5c4350] bg-blush-50 border border-blush-100 hover:bg-blush-100 hover:text-blush-700 transition"
            >
              {l.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
