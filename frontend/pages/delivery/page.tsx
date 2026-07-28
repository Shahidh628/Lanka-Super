import Link from "next/link";
import { auth } from "@/auth";
import { prisma } from "@/services/prisma";
import { redirect } from "next/navigation";

const STATUS_COLORS: Record<string, string> = {
  PENDING: "bg-yellow-100 text-yellow-700",
  CONFIRMED: "bg-blue-100 text-blue-700",
  PREPARING: "bg-purple-100 text-purple-700",
  OUT_FOR_DELIVERY: "bg-orange-100 text-orange-700",
  DELIVERED: "bg-green-100 text-green-700",
  CANCELLED: "bg-red-100 text-red-700",
};

export default async function DeliveryDashboard() {
  const session = await auth();
  if (!session) redirect("/login");

  const partner = await prisma.deliveryPartner.findUnique({ where: { userId: session.user.id } });
  if (!partner) return <div className="p-8">Partner profile not found</div>;

  const orders = await prisma.order.findMany({
    where: { deliveryPartnerId: partner.id, status: { notIn: ["DELIVERED", "CANCELLED"] } },
    include: { address: true, customer: { include: { user: true } }, items: true },
    orderBy: { createdAt: "desc" },
  });

  const history = await prisma.order.findMany({
    where: { deliveryPartnerId: partner.id, status: { in: ["DELIVERED", "CANCELLED"] } },
    orderBy: { updatedAt: "desc" },
    take: 5,
  });

  return (
    <main className="max-w-6xl mx-auto px-6 py-8">
      <h2 className="text-3xl font-bold mb-2">Welcome, {session.user.name}</h2>
      <p className="text-gray-600 mb-6">You have {orders.length} active order(s)</p>

      <h3 className="text-xl font-bold mb-4">Active Orders</h3>
      {orders.length === 0 ? (
        <div className="bg-white p-12 rounded-2xl shadow-sm border text-center text-gray-500">
          No assigned orders right now. Check back later.
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((o) => (
            <Link key={o.id} href={`/delivery/orders/${o.id}`} className="block bg-white p-6 rounded-xl shadow-sm border hover:shadow-md transition">
              <div className="flex justify-between items-start mb-3">
                <div>
                  <p className="font-bold">Order #{o.orderNumber}</p>
                  <p className="text-sm text-gray-500">{o.customer.user.name} · {o.address.phone}</p>
                  <p className="text-sm text-gray-600 mt-1">{o.address.addressLine}, {o.address.city}</p>
                </div>
                <span className={`px-3 py-1 rounded-full text-xs font-medium ${STATUS_COLORS[o.status] ?? "bg-gray-100"}`}>
                  {o.status.replace(/_/g, " ")}
                </span>
              </div>
              <div className="flex justify-between items-center text-sm pt-3 border-t">
                <span className="text-gray-500">{o.items.length} items · {o.paymentMethod}</span>
                <span className="font-bold">Rs. {o.total.toFixed(2)}</span>
              </div>
            </Link>
          ))}
        </div>
      )}

      {history.length > 0 && (
        <>
          <h3 className="text-xl font-bold mb-4 mt-10">Recent History</h3>
          <div className="space-y-2">
            {history.map((o) => (
              <div key={o.id} className="bg-white p-3 rounded-lg border flex justify-between text-sm">
                <span>#{o.orderNumber}</span>
                <span className={`px-2 py-0.5 rounded-full text-xs ${STATUS_COLORS[o.status]}`}>{o.status}</span>
              </div>
            ))}
          </div>
        </>
      )}
    </main>
  );
}