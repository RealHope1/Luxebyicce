import Link from "next/link";
import { requireAdmin, hasRole, ADMIN_ROLES } from "@/lib/auth";
import { LayoutDashboard, Package, ShoppingCart, Users, Settings, LogOut, Megaphone, Send } from "lucide-react";

export const dynamic = "force-dynamic";

const NAV = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/products", label: "Products", icon: Package },
  { href: "/admin/marketing", label: "WhatsApp ads", icon: Megaphone },
  { href: "/admin/ads", label: "Ad campaigns", icon: Send },
  { href: "/admin/orders", label: "Orders", icon: ShoppingCart },
  { href: "/admin/customers", label: "Customers", icon: Users },
  { href: "/admin/settings", label: "Settings", icon: Settings },
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const profile = await requireAdmin();
  const isSuper = hasRole(profile, ["SUPER_ADMIN"]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div>
          <h1 className="text-2xl font-extrabold text-ink">Admin dashboard</h1>
          <p className="text-[12px] text-muted">Signed in as {profile.fullName ?? profile.phone ?? profile.email} · {profile.roles.map((r) => r.role.toLowerCase().replace(/_/g, " ")).join(", ")}</p>
        </div>
        <form action="/api/auth/logout" method="post">
          <button className="text-[12px] font-bold text-red-600 bg-red-50 px-4 py-2 rounded-full hover:bg-red-100 transition flex items-center gap-1.5">
            <LogOut className="w-3.5 h-3.5" /> Sign out
          </button>
        </form>
      </div>

      <div className="grid lg:grid-cols-[220px_1fr] gap-6">
        <nav className="bg-white rounded-2xl border border-blush-100 p-2 h-fit flex lg:flex-col gap-1 overflow-x-auto lg:overflow-visible [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {NAV.map((item) => (
            <Link key={item.href} href={item.href} className="flex items-center gap-3 px-4 py-2.5 rounded-xl text-[13px] font-semibold text-[#5c4350] hover:bg-blush-100 hover:text-blush-700 transition whitespace-nowrap shrink-0 lg:shrink">
              <item.icon className="w-4 h-4" /> {item.label}
            </Link>
          ))}
        </nav>
        <div className="min-w-0">{children}</div>
      </div>
    </div>
  );
}
