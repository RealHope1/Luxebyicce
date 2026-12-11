import { prisma } from "@/lib/prisma";
import { requireAdmin, hasRole } from "@/lib/auth";
import { getBusinessSettings } from "@/lib/business";
import { saveSettings } from "@/app/admin/(dashboard)/settings/actions";
import { env } from "@/lib/env";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin · Settings" };

export default async function AdminSettingsPage() {
  const profile = await requireAdmin();
  const isSuper = hasRole(profile, ["SUPER_ADMIN"]);
  const settings = await getBusinessSettings();

  return (
    <div className="max-w-2xl space-y-6">
      <section className="bg-white rounded-2xl border border-blush-100 p-6">
        <h2 className="font-extrabold text-ink mb-1">Business information</h2>
        <p className="text-[12px] text-muted mb-5">Shown across the storefront and receipts.</p>
        <form action={async (fd) => { "use server"; await saveSettings(fd); }} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <Field label="Store name"><input name="storeName" defaultValue={settings.storeName} className={inputCls} /></Field>
            <Field label="Slogan"><input name="slogan" defaultValue={settings.slogan} className={inputCls} /></Field>
            <Field label="Tagline"><input name="tagline" defaultValue={settings.tagline} className={inputCls} /></Field>
            <Field label="Location"><input name="location" defaultValue={settings.location} className={inputCls} /></Field>
            <Field label="WhatsApp (primary)"><input name="whatsappPrimary" defaultValue={settings.whatsappPrimary} className={inputCls} /></Field>
            <Field label="WhatsApp (secondary)"><input name="whatsappSecondary" defaultValue={settings.whatsappSecondary} className={inputCls} /></Field>
            <Field label="Email"><input name="email" type="email" defaultValue={settings.email} className={inputCls} /></Field>
            <Field label="Currency"><input name="currency" defaultValue={settings.currency} className={inputCls} /></Field>
            <Field label="Delivery fee (GH₵)"><input name="deliveryFeeGhs" type="number" step="0.01" min="0" defaultValue={settings.deliveryFeeGhs} className={inputCls} /></Field>
            <Field label="Free delivery above (GH₵, blank = never)"><input name="freeDeliveryThresholdGhs" type="number" step="0.01" min="0" defaultValue={settings.freeDeliveryThresholdGhs ?? ""} className={inputCls} /></Field>
          </div>
          <Field label="Announcement bar"><input name="announcement" defaultValue={settings.announcement} className={inputCls} /></Field>
          <div className="pt-2 border-t border-blush-100">
            <p className="text-[11px] font-bold tracking-[0.18em] uppercase text-blush-600 mb-3">Social profiles & Google</p>
            <div className="grid sm:grid-cols-2 gap-4">
              <Field label="Instagram URL"><input name="instagramUrl" type="url" defaultValue={settings.instagramUrl} className={inputCls} /></Field>
              <Field label="TikTok URL"><input name="tiktokUrl" type="url" defaultValue={settings.tiktokUrl} className={inputCls} /></Field>
              <Field label="Facebook URL"><input name="facebookUrl" type="url" defaultValue={settings.facebookUrl} className={inputCls} /></Field>
              <Field label="Google Business Profile URL"><input name="googleBusinessUrl" type="url" defaultValue={settings.googleBusinessUrl} placeholder="https://g.page/..." className={inputCls} /></Field>
            </div>
            <p className="mt-2 text-[11px] text-muted">Leave blank to hide a link. Find your Google Business link via “Share profile” in your Google Business Profile manager.</p>
          </div>
          <button disabled={!isSuper} className="bg-blush-700 hover:bg-blush-800 disabled:opacity-40 text-white font-bold text-sm px-8 py-3 rounded-full transition">
            Save settings
          </button>
          {!isSuper && <p className="text-[11px] text-muted">Only super admins can change settings.</p>}
        </form>
      </section>

      <section className="bg-white rounded-2xl border border-blush-100 p-6">
        <h2 className="font-extrabold text-ink mb-4">Integration status</h2>
        <div className="space-y-2.5 text-[13px]">
          <StatusRow label="Database" ok={Boolean(process.env.DATABASE_URL)} />
          <StatusRow label="Supabase" ok={Boolean(env.NEXT_PUBLIC_SUPABASE_URL)} />
          <StatusRow label="Paystack" ok={Boolean(env.PAYSTACK_SECRET_KEY)} />
          <StatusRow label="WhatsApp Cloud API" ok={Boolean(env.WHATSAPP_ACCESS_TOKEN && env.WHATSAPP_PHONE_NUMBER_ID)} />
        </div>
        <p className="mt-4 text-[11px] text-muted">Configure credentials in environment variables — see DEPLOYMENT.md.</p>
      </section>
    </div>
  );
}

function StatusRow({ label, ok }: { label: string; ok: boolean }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-[#5c4350]">{label}</span>
      <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full ${ok ? "bg-green-100 text-green-700" : "bg-amber-100 text-amber-700"}`}>
        {ok ? "CONFIGURED" : "NOT CONFIGURED"}
      </span>
    </div>
  );
}

const inputCls = "w-full rounded-xl border border-blush-200 bg-blush-50 px-4 py-2.5 text-sm outline-none focus:border-blush-400";
function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="block"><span className="block text-[11px] font-bold tracking-wide text-muted uppercase mb-1.5">{label}</span>{children}</label>;
}
