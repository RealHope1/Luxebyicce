import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { SubscriberManager } from "@/components/subscriber-manager";
import { ArrowLeft, Users } from "lucide-react";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin · WhatsApp subscribers" };

export default async function SubscribersPage() {
  await requireAdmin();

  const subscribers = await prisma.whatsAppSubscriber.findMany({
    orderBy: { createdAt: "desc" },
    take: 500,
    select: { id: true, phone: true, name: true, optedIn: true, source: true, createdAt: true },
  });
  const optedIn = subscribers.filter((s) => s.optedIn).length;

  return (
    <div>
      <Link href="/admin/ads" className="inline-flex items-center gap-1.5 text-[12px] font-bold text-muted hover:text-blush-700 mb-4">
        <ArrowLeft className="w-3.5 h-3.5" /> Back to campaigns
      </Link>
      <h2 className="text-xl font-extrabold text-ink flex items-center gap-2 mb-1">
        <Users className="w-5 h-5 text-blush-600" /> WhatsApp subscribers
      </h2>
      <p className="text-[12px] text-muted mb-5">
        {optedIn} opted-in · {subscribers.length} total. Only opted-in numbers receive campaigns.
      </p>
      <SubscriberManager subscribers={subscribers.map((s) => ({ ...s, createdAt: s.createdAt.toISOString() }))} />
    </div>
  );
}
