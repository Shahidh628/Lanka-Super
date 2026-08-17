import Link from "next/link";
import { prisma } from "@/services/prisma";

const STATUS_COLORS: Record<string, string> = {
  PENDING: "bg-yellow-100 text-yellow-700",
  CONFIRMED: "bg-blue-100 text-blue-700",
  PREPARING: "bg-purple-100 text-purple-700",
  OUT_FOR_DELIVERY: "bg-orange-100 text-orange-700",
  DELIVERED: "bg-green-100 text-green-700",
  CANCELLED: "bg-red-100 text-red-700",
};

const VALID_STATUSES = ["PENDING", "CONFIRMED", "PREPARING", "OUT_FOR_DELIVERY", "DELIVERED", "CANCELLED"];

type SearchParams = Promise<{ status?: string }>;

export default async function AdminOrdersPage({ searchParams }: { searchParams: SearchParams }) {
  const { status } = await searchParams;
  const activeStatus = status && VALID_STATUSES.includes(status) ? status : null;

  const [orders, totalCount] = await Promise.all([
    prisma.order.findMany({
      where: activeStatus ? { status: activeStatus } : undefined,
      include: { customer: { include: { user: true } }, items: true, deliveryPartner: { include: { user: true } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.order.count(),
  ]);

  return (
    <main className="max-w-7xl mx-auto px-6 py-8">
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <h2 className="text-3xl font-bold">
          Orders {activeStatus ? <span className="text-gray-400 font-normal text-xl">— {activeStatus.replace(/_/g, " ")}</span> : null} ({orders.length})
        </h2>
        <div className="flex flex-wrap gap-2 text-sm">
          <FilterPill href="/admin/orders" label={`All (${totalCount})`} active={!activeStatus} />
          {VALID_STATUSES.map((s) => (
            <FilterPill key={s} href={`/admin/orders?status=${s}`} label={s.replace(/_/g, " ")} active={activeStatus === s} />
          ))}
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-50 border-b">
            <tr className="text-left text-sm text-gray-600">
              <th className="px-4 py-3">Order #</th>
              <th className="px-4 py-3">Customer</th>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3">Items</th>
              <th className="px-4 py-3">Total</th>
              <th className="px-4 py-3">Payment</th>
              <th className="px-4 py-3">Partner</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Action</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((o) => (
              <tr key={o.id} className="border-b text-sm">
                <td className="px-4 py-3 font-mono text-xs">{o.orderNumber}</td>
                <td className="px-4 py-3">{o.customer.user.name}</td>
                <td className="px-4 py-3 text-gray-500 text-xs">{new Date(o.createdAt).toLocaleString()}</td>
                <td className="px-4 py-3">{o.items.length}</td>
                <td className="px-4 py-3 font-medium">Rs. {o.total.toFixed(2)}</td>
                <td className="px-4 py-3 text-xs">{o.paymentMethod}</td>
                <td className="px-4 py-3 text-xs">{o.deliveryPartner?.user.name ?? "-"}</td>
                <td className="px-4 py-3">
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${STATUS_COLORS[o.status] ?? "bg-gray-100"}`}>
                    {o.status}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <Link href={`/admin/orders/${o.id}`} className="text-emerald-700 hover:underline text-sm">Manage</Link>
                </td>
              </tr>
            ))}
            {orders.length === 0 && (
              <tr><td colSpan={9} className="px-4 py-8 text-center text-gray-500">
                {activeStatus ? `No ${activeStatus.replace(/_/g, " ").toLowerCase()} orders.` : "No orders yet"}
              </td></tr>
            )}
          </tbody>
        </table>
      </div>
    </main>
  );
}

function FilterPill({ href, label, active }: { href: string; label: string; active: boolean }) {
  return (
    <Link
      href={href}
      className={`px-3 py-1.5 rounded-full font-medium transition ${
        active ? "bg-emerald-600 text-white" : "bg-white border text-gray-600 hover:bg-gray-50"
      }`}
    >
      {label}
    </Link>
  );
}
