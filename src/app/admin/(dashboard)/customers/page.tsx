import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { formatCurrency } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin · Customers" };

interface CustomerRow {
  key: string;
  profileId: string | null;
  name: string | null;
  phone: string | null;
  email: string | null;
  orders: number;
  spent: number;
  suspended: boolean;
  joined: Date;
}

export default async function AdminCustomersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  await requireAdmin();
  const sp = await searchParams;
  const q = sp.q?.trim().toLowerCase();

  // Order-centric view: every buyer appears, including guests, and the
  // name/phone shown always come from what they filled in at checkout.
  const orders = await prisma.order.findMany({
    where: { status: { notIn: ["CANCELLED", "REFUNDED"] } },
    select: {
      profileId: true,
      customerName: true,
      phone: true,
      email: true,
      total: true,
      createdAt: true,
      profile: {
        select: {
          id: true,
          fullName: true,
          phone: true,
          email: true,
          suspended: true,
          createdAt: true,
        },
      },
    },
    orderBy: { createdAt: "desc" },
    take: 2000,
  });

  const byKey = new Map<string, CustomerRow>();
  for (const o of orders) {
    const key = o.profileId ?? `guest:${o.phone}`;
    let row = byKey.get(key);
    if (!row) {
      row = {
        key,
        profileId: o.profileId,
        name: o.customerName || o.profile?.fullName || null,
        phone: o.phone || o.profile?.phone || null,
        email: o.email || o.profile?.email || null,
        orders: 0,
        spent: 0,
        suspended: o.profile?.suspended ?? false,
        joined: o.createdAt,
      };
      byKey.set(key, row);
    } else {
      // Keep the freshest order details for name/phone/email.
      if (o.customerName) row.name = o.customerName;
      if (o.phone) row.phone = o.phone;
      if (o.email) row.email = o.email;
      if (o.createdAt < row.joined) row.joined = o.createdAt;
    }
    row.orders += 1;
    row.spent += Number(o.total);
  }

  // Include registered customers who have no orders yet.
  const knownIds = new Set([...byKey.values()].map((r) => r.profileId).filter(Boolean));
  const profiles = await prisma.profile.findMany({
    where: {
      roles: { some: { role: "CUSTOMER" } },
      id: { notIn: [...knownIds] as string[] },
    },
    select: { id: true, fullName: true, phone: true, email: true, suspended: true, createdAt: true },
    orderBy: { createdAt: "desc" },
    take: 200,
  });
  for (const p of profiles) {
    byKey.set(`profile:${p.id}`, {
      key: `profile:${p.id}`,
      profileId: p.id,
      name: p.fullName,
      phone: p.phone,
      email: p.email,
      orders: 0,
      spent: 0,
      suspended: p.suspended,
      joined: p.createdAt,
    });
  }

  let customers = [...byKey.values()].sort((a, b) => b.joined.getTime() - a.joined.getTime());
  if (q) {
    customers = customers.filter((c) =>
      [c.name, c.phone, c.email].some((v) => v?.toLowerCase().includes(q))
    );
  }
  customers = customers.slice(0, 100);

  return (
    <div>
      <form className="flex gap-2 mb-5">
        <input name="q" defaultValue={sp.q ?? ""} placeholder="Search phone, name, email…" className="rounded-full border border-blush-200 bg-white px-4 py-2 text-[13px] outline-none focus:border-blush-400 w-72" />
        <button className="bg-ink text-white text-[12px] font-bold px-4 py-2 rounded-full">Search</button>
      </form>

      <div className="bg-white rounded-2xl border border-blush-100 overflow-x-auto">
        <table className="w-full text-[13px]">
          <thead className="bg-blush-50 text-left text-[10px] font-bold tracking-[0.14em] uppercase text-muted">
            <tr>
              <th className="px-5 py-3">Customer</th>
              <th className="px-5 py-3">Phone</th>
              <th className="px-5 py-3">Orders</th>
              <th className="px-5 py-3">Total spent</th>
              <th className="px-5 py-3">Joined</th>
              <th className="px-5 py-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-blush-50">
            {customers.map((c) => (
              <tr key={c.key} className="hover:bg-blush-50/40">
                <td className="px-5 py-3">
                  <span className="font-semibold text-ink">{c.name ?? "—"}</span>
                  {c.email && <span className="block text-[11px] text-muted">{c.email}</span>}
                  {!c.profileId && <span className="block text-[10px] font-bold text-blush-500 uppercase tracking-wide">Guest</span>}
                </td>
                <td className="px-5 py-3 text-muted">{c.phone ?? "—"}</td>
                <td className="px-5 py-3">{c.orders}</td>
                <td className="px-5 py-3 font-bold text-blush-700">{formatCurrency(c.spent)}</td>
                <td className="px-5 py-3 text-muted text-[12px]">{c.joined.toLocaleDateString("en-GH")}</td>
                <td className="px-5 py-3">
                  <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full ${c.suspended ? "bg-red-100 text-red-600" : "bg-green-100 text-green-700"}`}>
                    {c.suspended ? "SUSPENDED" : "ACTIVE"}
                  </span>
                </td>
              </tr>
            ))}
            {customers.length === 0 && <tr><td colSpan={6} className="px-5 py-10 text-center text-muted">No customers found.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
