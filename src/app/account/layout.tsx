import Link from "next/link";
import { requireCustomer } from "@/lib/auth";
import { Package, MapPin, Heart, User, LogOut } from "lucide-react";
import { LogoutButton } from "@/components/logout-button";

export const dynamic = "force-dynamic";

export default async function AccountLayout({ children }: { children: React.ReactNode }) {
  const profile = await requireCustomer();

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="grid lg:grid-cols-[240px_1fr] gap-8">
        <aside>
          <div className="bg-white rounded-2xl border border-blush-100 p-5">
            <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blush-400 to-blush-700 grid place-items-center text-white font-extrabold text-lg">
              {(profile.fullName ?? profile.phone ?? profile.email ?? "?").slice(0, 1).toUpperCase()}
            </div>
            <p className="mt-3 font-extrabold text-ink">{profile.fullName ?? "Welcome"}</p>
            <p className="text-[12px] text-muted">{profile.phone ?? profile.email}</p>
          </div>
          <nav className="mt-4 bg-white rounded-2xl border border-blush-100 p-2 flex lg:flex-col gap-1 overflow-x-auto lg:overflow-visible [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <NavLink href="/account" icon={<User className="w-4 h-4" />} label="Overview" />
            <NavLink href="/account/orders" icon={<Package className="w-4 h-4" />} label="My orders" />
            <NavLink href="/account/addresses" icon={<MapPin className="w-4 h-4" />} label="Addresses" />
            <NavLink href="/account/wishlist" icon={<Heart className="w-4 h-4" />} label="Wishlist" />
          </nav>
          <form action="/api/auth/logout" method="post" className="mt-4">
            <LogoutButton />
          </form>
        </aside>
        <div>{children}</div>
      </div>
    </div>
  );
}

function NavLink({ href, icon, label }: { href: string; icon: React.ReactNode; label: string }) {
  return (
    <Link href={href} className="flex items-center gap-3 px-4 py-2.5 rounded-xl text-[13px] font-semibold text-[#5c4350] hover:bg-blush-100 hover:text-blush-700 transition whitespace-nowrap shrink-0 lg:shrink">
      {icon} {label}
    </Link>
  );
}
