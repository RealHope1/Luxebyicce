import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { getAdProducts } from "@/services/ads";
import { Megaphone, Users, Package, Send, CheckCheck, AlertTriangle } from "lucide-react";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin · Ad campaigns" };

export default async function AdsDashboardPage() {
  await requireAdmin();

  const [products, subscribers, campaigns, messageStats, recentCampaigns] = await Promise.all([
    getAdProducts(),
    prisma.whatsAppSubscriber.count({ where: { optedIn: true } }),
    prisma.adCampaign.count(),
    prisma.campaignMessage.groupBy({ by: ["status"], _count: { _all: true } }),
    prisma.adCampaign.findMany({
      orderBy: { createdAt: "desc" },
      take: 8,
      include: { _count: { select: { products: true, messages: true } } },
    }),
  ]);

  const promoCount = products.filter((p) => p.discountPct > 0).length;
  const stat = Object.fromEntries(messageStats.map((s) => [s.status, s._count._all]));

  const cards = [
    { label: "Products in catalogue", value: products.length, sub: `${promoCount} on promotion`, icon: Package, href: "/admin/products" },
    { label: "WhatsApp subscribers", value: subscribers, sub: "opted-in", icon: Users, href: "/admin/ads/subscribers" },
    { label: "Campaigns", value: campaigns, sub: "all time", icon: Megaphone, href: "/admin/ads" },
    { label: "Messages sent", value: stat.SENT ?? 0, sub: `${stat.DELIVERED ?? 0} delivered · ${stat.READ ?? 0} read`, icon: Send, href: "/admin/ads" },
    { label: "Failed messages", value: stat.FAILED ?? 0, sub: "needs attention", icon: AlertTriangle, href: "/admin/ads" },
  ];

  const statusColor: Record<string, string> = {
    DRAFT: "bg-blush-50 text-blush-700",
    SCHEDULED: "bg-amber-50 text-amber-700",
    SENDING: "bg-blue-50 text-blue-700",
    SENT: "bg-emerald-50 text-emerald-700",
    FAILED: "bg-red-50 text-red-700",
    CANCELLED: "bg-muted/20 text-muted",
  };

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div>
          <h2 className="text-xl font-extrabold text-ink flex items-center gap-2">
            <Megaphone className="w-5 h-5 text-blush-600" /> Ad campaigns
          </h2>
          <p className="text-[12px] text-muted mt-1">
            Automatically advertise your live product catalogue on WhatsApp — product cards with images, prices and SHOP NOW links.
          </p>
        </div>
        <div className="flex gap-2">
          <Link href="/admin/ads/subscribers" className="text-[12px] font-bold text-[#5c4350] bg-white border border-blush-200 px-4 py-2.5 rounded-full hover:border-blush-400 transition">
            Subscribers
          </Link>
          <Link href="/admin/ads/new" className="inline-flex items-center gap-1.5 text-[12px] font-bold text-white bg-blush-700 px-5 py-2.5 rounded-full hover:bg-blush-800 transition">
            + New campaign
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 mb-8">
        {cards.map((c) => (
          <Link key={c.label} href={c.href} className="bg-white rounded-2xl border border-blush-100 p-4 hover:border-blush-300 hover:shadow-card transition">
            <c.icon className="w-4 h-4 text-blush-500 mb-2" />
            <p className="text-2xl font-extrabold text-ink">{c.value}</p>
            <p className="text-[11px] font-bold text-muted">{c.label}</p>
            <p className="text-[10.5px] text-blush-600 mt-0.5">{c.sub}</p>
          </Link>
        ))}
      </div>

      <section className="bg-white rounded-2xl border border-blush-100 p-6">
        <h3 className="font-extrabold text-ink mb-4">Recent campaigns</h3>
        {recentCampaigns.length === 0 ? (
          <p className="text-[13px] text-muted py-6 text-center">
            No campaigns yet. <Link href="/admin/ads/new" className="text-blush-700 font-bold">Create your first WhatsApp ad campaign →</Link>
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-[13px]">
              <thead>
                <tr className="text-left text-[11px] font-bold tracking-wide text-muted uppercase border-b border-blush-100">
                  <th className="pb-2 pr-4">Campaign</th>
                  <th className="pb-2 pr-4">Products</th>
                  <th className="pb-2 pr-4">Messages</th>
                  <th className="pb-2 pr-4">Status</th>
                  <th className="pb-2 pr-4">Scheduled</th>
                  <th className="pb-2"></th>
                </tr>
              </thead>
              <tbody>
                {recentCampaigns.map((c) => (
                  <tr key={c.id} className="border-b border-blush-50 last:border-0">
                    <td className="py-3 pr-4 font-semibold text-ink">{c.name}</td>
                    <td className="py-3 pr-4 text-[#5c4350]">{c._count.products}</td>
                    <td className="py-3 pr-4 text-[#5c4350]">{c._count.messages}</td>
                    <td className="py-3 pr-4">
                      <span className={`text-[10.5px] font-bold px-2.5 py-1 rounded-full ${statusColor[c.status] ?? "bg-blush-50 text-blush-700"}`}>
                        {c.status}
                      </span>
                    </td>
                    <td className="py-3 pr-4 text-muted text-[12px]">
                      {c.scheduledAt ? c.scheduledAt.toLocaleString("en-GH", { dateStyle: "medium", timeStyle: "short" }) : "—"}
                    </td>
                    <td className="py-3">
                      <Link href={`/admin/ads/${c.id}`} className="text-[12px] font-bold text-blush-700 hover:underline">Open</Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="mt-6 bg-gradient-to-br from-plum-900 to-blush-800 rounded-3xl p-6 text-white">
        <h3 className="font-extrabold flex items-center gap-2"><CheckCheck className="w-4 h-4" /> How it works</h3>
        <ol className="mt-3 text-[12.5px] text-white/80 space-y-1.5 list-decimal list-inside">
          <li>Pick products — all in-stock items, promos only, new arrivals, a category, or hand-picked IDs.</li>
          <li>AI/template copy is generated per product automatically.</li>
          <li>Preview the WhatsApp product cards before sending.</li>
          <li>Send now or schedule — the cron worker delivers cards with a SHOP NOW button to every opted-in subscriber.</li>
          <li>Customers tap SHOP NOW and land on the exact product page.</li>
        </ol>
      </section>
    </div>
  );
}
