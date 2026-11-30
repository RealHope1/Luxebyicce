import { prisma } from "@/lib/prisma";
import { requireCustomer } from "@/lib/auth";
import { AddressForm } from "@/components/address-form";
import { MapPin } from "lucide-react";

export const dynamic = "force-dynamic";
export const metadata = { title: "My addresses" };

export default async function AddressesPage() {
  const profile = await requireCustomer();
  const addresses = await prisma.address.findMany({
    where: { profileId: profile.id },
    orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }],
  });

  return (
    <div>
      <h1 className="text-2xl font-extrabold text-ink">Delivery addresses</h1>
      <p className="text-[13px] text-muted mt-1">Save addresses for faster checkout.</p>

      <div className="mt-6 grid lg:grid-cols-[360px_1fr] gap-6 items-start">
        <section className="bg-white rounded-2xl border border-blush-100 p-6">
          <h2 className="font-extrabold text-ink mb-4">Add address</h2>
          <AddressForm />
        </section>
        <div className="space-y-4">
          {addresses.length === 0 && (
            <div className="bg-white rounded-2xl border border-blush-100 p-10 text-center text-sm text-muted">
              <MapPin className="w-8 h-8 mx-auto text-blush-300 mb-3" /> No saved addresses yet.
            </div>
          )}
          {addresses.map((a) => (
            <div key={a.id} className="bg-white rounded-2xl border border-blush-100 p-5 flex items-start justify-between gap-4">
              <div>
                <p className="font-bold text-ink text-[14px]">{a.label} {a.isDefault && <span className="ml-2 text-[10px] font-bold text-blush-600 bg-blush-100 px-2 py-0.5 rounded-full">DEFAULT</span>}</p>
                <p className="text-[13px] text-[#5c4350] mt-1">{a.address}</p>
                <p className="text-[12px] text-muted">{a.city}, {a.region}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
