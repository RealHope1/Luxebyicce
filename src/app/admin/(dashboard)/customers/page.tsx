import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { formatCurrency } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin · Customers" };

export default async function AdminCustomersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  await requireAdmin();
  const sp = await searchParams;
  const q = sp.q?.trim();

  const customers = await prisma.profile.findMany({
    where: {
      roles: { some: { role: "CUSTOMER" } },
      ...(q
        ? { OR: [{ phone: { contains: q } }, { fullName: { contains: q, mode: "insensitive" } }, { email: { contains: q, mode: "insensitive" } }] }
        : {}),
    },
    include: {
      roles: true,
      _count: { select: { orders: true } },
      orders: { where: { status: { notIn: ["CANCELLED", "REFUNDED"] } }, select: { total: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  return (
    <div>
      <form className="flex gap-2 mb-5">
        <input name="q" defaultValue={q ?? ""} placeholder="Search phone, name, email…" className="rounded-full border border-blush-200 bg-white px-4 py-2 text-[13px] outline-none focus:border-blush-400 w-72" />
        <button className="bg-ink text-white text-[12px] font-bold px-4 py-2 rounded-full">Search</button>
      </form>

      <div className="bg-white rounded-2xl border border-blush-100 overflow-hidden">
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
            {customers.map((c) => {
              const spent = c.orders.reduce((s, o) => s + Number(o.total), 0);
              return (
                <tr key={c.id} className="hover:bg-blush-50/40">
                  <td className="px-5 py-3 font-semibold text-ink">{c.fullName ?? "—"}</td>
                  <td className="px-5 py-3 text-muted">{c.phone ?? c.email ?? "—"}</td>
                  <td className="px-5 py-3">{c._count.orders}</td>
                  <td className="px-5 py-3 font-bold text-blush-700">{formatCurrency(spent)}</td>
                  <td className="px-5 py-3 text-muted text-[12px]">{c.createdAt.toLocaleDateString("en-GH")}</td>
                  <td className="px-5 py-3">
                    <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full ${c.suspended ? "bg-red-100 text-red-600" : "bg-green-100 text-green-700"}`}>
                      {c.suspended ? "SUSPENDED" : "ACTIVE"}
                    </span>
                  </td>
                </tr>
              );
            })}
            {customers.length === 0 && <tr><td colSpan={6} className="px-5 py-10 text-center text-muted">No customers found.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
