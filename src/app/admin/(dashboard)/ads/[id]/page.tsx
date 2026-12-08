import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { CampaignActions } from "@/components/campaign-actions";
import { ArrowLeft, Megaphone } from "lucide-react";

export const dynamic = "force-dynamic";

const statusColor: Record<string, string> = {
  DRAFT: "bg-blush-50 text-blush-700",
  SCHEDULED: "bg-amber-50 text-amber-700",
  SENDING: "bg-blue-50 text-blue-700",
  SENT: "bg-emerald-50 text-emerald-700",
  FAILED: "bg-red-50 text-red-700",
  CANCELLED: "bg-muted/20 text-muted",
};

export default async function CampaignDetailPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;

  const campaign = await prisma.adCampaign.findUnique({
    where: { id },
    include: {
      products: {
        orderBy: { position: "asc" },
        include: {
          product: {
            select: {
              id: true, name: true, slug: true, price: true, compareAtPrice: true, stockQuantity: true, status: true,
              images: { take: 1, orderBy: { position: "asc" }, select: { url: true } },
            },
          },
        },
      },
    },
  });
  if (!campaign) notFound();

  const [msgStats, pendingCount, subscribersReached] = await Promise.all([
    prisma.campaignMessage.groupBy({ by: ["status"], where: { campaignId: id }, _count: { _all: true } }),
    prisma.campaignMessage.count({ where: { campaignId: id, status: "PENDING" } }),
    prisma.campaignMessage.findMany({
      where: { campaignId: id },
      select: { subscriberId: true },
      distinct: ["subscriberId"],
    }),
  ]);
  const stat = Object.fromEntries(msgStats.map((s) => [s.status, s._count._all]));
  const total = msgStats.reduce((n, s) => n + s._count._all, 0);

  const recentFailures = await prisma.campaignMessage.findMany({
    where: { campaignId: id, status: "FAILED" },
    orderBy: { createdAt: "desc" },
    take: 10,
    select: { phone: true, productName: true, error: true, attempts: true },
  });

  return (
    <div>
      <Link href="/admin/ads" className="inline-flex items-center gap-1.5 text-[12px] font-bold text-muted hover:text-blush-700 mb-4">
        <ArrowLeft className="w-3.5 h-3.5" /> Back to campaigns
      </Link>

      <div className="flex flex-wrap items-start justify-between gap-4 mb-6">
        <div>
          <h2 className="text-xl font-extrabold text-ink flex items-center gap-2">
            <Megaphone className="w-5 h-5 text-blush-600" /> {campaign.name}
          </h2>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-[12px]">
            <span className={`font-bold px-2.5 py-1 rounded-full ${statusColor[campaign.status]}`}>{campaign.status}</span>
            {campaign.scheduledAt && (
              <span className="text-muted">Scheduled: {campaign.scheduledAt.toLocaleString("en-GH", { dateStyle: "medium", timeStyle: "short" })}</span>
            )}
            {campaign.finishedAt && (
              <span className="text-muted">Finished: {campaign.finishedAt.toLocaleString("en-GH", { dateStyle: "medium", timeStyle: "short" })}</span>
            )}
          </div>
          {campaign.headline && <p className="mt-2 text-[13px] font-bold text-blush-700">{campaign.headline}</p>}
        </div>
        <CampaignActions campaignId={campaign.id} status={campaign.status} pendingCount={pendingCount} />
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mb-6">
        {[
          { label: "Products", value: campaign.products.length },
          { label: "Subscribers", value: subscribersReached.length },
          { label: "Queued", value: total },
          { label: "Delivered", value: (stat.DELIVERED ?? 0) + (stat.READ ?? 0) },
          { label: "Failed", value: stat.FAILED ?? 0 },
        ].map((s) => (
          <div key={s.label} className="bg-white rounded-2xl border border-blush-100 p-4">
            <p className="text-xl font-extrabold text-ink">{s.value}</p>
            <p className="text-[11px] font-bold text-muted">{s.label}</p>
          </div>
        ))}
      </div>

      <div className="grid lg:grid-cols-[1fr_340px] gap-6 items-start">
        {/* Products */}
        <section className="bg-white rounded-2xl border border-blush-100 p-6">
          <h3 className="font-extrabold text-ink mb-4">Products in this campaign ({campaign.products.length})</h3>
          <div className="space-y-2.5">
            {campaign.products.map((cp) => {
              const p = cp.product;
              const price = Number(p.price);
              const was = p.compareAtPrice ? Number(p.compareAtPrice) : null;
              return (
                <div key={cp.id} className="flex items-center gap-3 rounded-xl border border-blush-50 p-2.5">
                  <div className="w-12 h-12 rounded-lg bg-blush-50 overflow-hidden shrink-0">
                    {p.images[0] ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={p.images[0].url} alt={p.name} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full grid place-items-center">🛍️</div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-[12.5px] font-bold text-ink truncate">{p.name}</p>
                    <p className="text-[11px] text-muted">
                      GH₵{price.toLocaleString()}
                      {was && was > price && <span className="line-through ml-1.5">GH₵{was.toLocaleString()}</span>}
                      {p.status !== "ACTIVE" && <span className="ml-2 text-red-500 font-bold">({p.status.toLowerCase()} — will be skipped)</span>}
                      {p.stockQuantity <= 0 && p.status === "ACTIVE" && <span className="ml-2 text-amber-600 font-bold">(out of stock — will be skipped)</span>}
                    </p>
                  </div>
                  <Link href={`/products/${p.slug}`} className="text-[11px] font-bold text-blush-700 hover:underline shrink-0">View</Link>
                </div>
              );
            })}
          </div>
        </section>

        {/* Intro + failures */}
        <div className="space-y-6">
          {campaign.intro && (
            <section className="bg-white rounded-2xl border border-blush-100 p-5">
              <h3 className="font-extrabold text-ink mb-2 text-[14px]">Intro broadcast</h3>
              <pre className="whitespace-pre-wrap text-[11.5px] leading-relaxed text-[#5c4350] bg-blush-50 rounded-xl p-3 font-sans max-h-56 overflow-auto">{campaign.intro}</pre>
            </section>
          )}
          {recentFailures.length > 0 && (
            <section className="bg-white rounded-2xl border border-red-100 p-5">
              <h3 className="font-extrabold text-red-600 mb-2 text-[14px]">Recent failures</h3>
              <div className="space-y-2">
                {recentFailures.map((f, i) => (
                  <div key={i} className="text-[11.5px] text-[#5c4350]">
                    <span className="font-bold">{f.phone}</span>
                    {f.productName && <span className="text-muted"> · {f.productName}</span>}
                    <p className="text-red-500">{f.error}</p>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
