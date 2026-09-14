import Link from "next/link";
import { auth } from "@/auth";
import { prisma } from "@/services/prisma";
import { redirect } from "next/navigation";
import { formatRs } from "@/utils/format";

const STATUS_COLORS: Record<string, string> = {
  PENDING: "bg-yellow-100 text-yellow-700",
  CONFIRMED: "bg-blue-100 text-blue-700",
  PREPARING: "bg-purple-100 text-purple-700",
  OUT_FOR_DELIVERY: "bg-orange-100 text-orange-700",
  DELIVERED: "bg-green-100 text-green-700",
  CANCELLED: "bg-red-100 text-red-700",
};

// Same underlying status, just worded from the customer's side - they "received" it.
const STATUS_LABELS: Record<string, string> = { DELIVERED: "RECEIVED" };

export default async function OrdersPage() {
  const session = await auth();
  if (!session) redirect("/login");

  const customer = await prisma.customer.findUnique({
    where: { userId: session.user.id },
    include: {
      orders: {
        include: { items: { include: { product: true } } },
        orderBy: { createdAt: "desc" },
      },
    },
  });

  const orders = customer?.orders ?? [];

  return (
    <main className="max-w-4xl mx-auto px-6 py-8">
      <h1 className="text-3xl font-bold mb-6">My Orders</h1>
      {orders.length === 0 ? (
        <div className="bg-white p-12 rounded-2xl shadow-sm border text-center">
          <p className="text-gray-500 mb-4 text-lg font-medium">No orders yet</p>
          <Link href="/customer/products" className="inline-block px-6 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700">
            Browse products
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((o) => (
            <Link key={o.id} href={`/customer/orders/${o.id}`} className="block bg-white p-6 rounded-xl shadow-sm border hover:shadow-md transition">
              <div className="flex justify-between items-start mb-3">
                <div>
                  <p className="font-bold">Order #{o.orderNumber}</p>
                  <p className="text-sm text-gray-500">{new Date(o.createdAt).toLocaleString()}</p>
                </div>
                <span className={`px-3 py-1 rounded-full text-xs font-medium ${STATUS_COLORS[o.status] ?? "bg-gray-100"}`}>
                  {(STATUS_LABELS[o.status] ?? o.status).replace(/_/g, " ")}
                </span>
              </div>
              <div className="text-sm text-gray-600 mb-3">
                {o.items.length} item(s) ·{" "}
                {o.paymentMethod === "COD" ? "Cash on Delivery" :
                  o.cardBrand && o.cardLast4 ? `${o.cardBrand} ****${o.cardLast4}` : "Online Payment"}
                {o.paymentStatus === "PAID" && (
                  <span className="ml-2 inline-block px-2 py-0.5 bg-green-100 text-green-700 text-xs rounded font-medium">PAID</span>
                )}
              </div>
              <div className="flex justify-between items-center pt-3 border-t">
                <p className="text-sm text-emerald-700">View details &rarr;</p>
                <p className="font-bold text-emerald-700">{formatRs(o.total)}</p>
              </div>
            </Link>
          ))}
        </div>
      )}
    </main>
  );
}