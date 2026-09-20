import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/services/prisma";
import DeliveryOrderActions from "@/components/DeliveryOrderActions";
import OrderChat from "@/components/OrderChat";
import TrackingMap from "@/components/TrackingMap";
import LiveLocationUpdater from "@/components/LiveLocationUpdater";

type Params = Promise<{ id: string }>;

export default async function DeliveryOrderPage({ params }: { params: Params }) {
  const { id } = await params;
  const session = await auth();
  if (!session) redirect("/login");

  const order = await prisma.order.findUnique({
    where: { id },
    include: {
      customer: { include: { user: true } },
      address: true,
      items: { include: { product: true } },
    },
  });
  if (!order) notFound();

  const partner = await prisma.deliveryPartner.findUnique({ where: { userId: session.user.id } });
  if (!partner || order.deliveryPartnerId !== partner.id) {
    return <div className="p-8 text-red-600">This order is not assigned to you.</div>;
  }

  const showMap = order.address.latitude && order.address.longitude;
  const isActive = order.status === "OUT_FOR_DELIVERY";

  return (
    <main className="max-w-5xl mx-auto px-6 py-8">
      <Link href="/delivery" className="text-blue-700 hover:underline mb-4 inline-block">Back to my orders</Link>
      <h2 className="text-3xl font-bold mb-2">Order #{order.orderNumber}</h2>
      <p className="text-gray-500 mb-6">Status: {order.status.replace(/_/g, " ")}</p>

      {showMap && (
        <div className="bg-white p-6 rounded-2xl shadow-sm border mb-6">
          <div className="flex justify-between items-center mb-3">
            <h3 className="font-bold">Navigation</h3>
            <a target="_blank" rel="noopener"
              href={`https://www.openstreetmap.org/directions?to=${order.address.latitude},${order.address.longitude}`}
              className="text-sm text-blue-700 hover:underline">
              Open directions
            </a>
          </div>
          <TrackingMap orderId={order.id} customerLat={order.address.latitude!} customerLng={order.address.longitude!} vehicleType={partner.vehicleType} />
          <div className="mt-3">
            <LiveLocationUpdater orderId={order.id} active={isActive} />
          </div>
        </div>
      )}

      <div className="grid md:grid-cols-3 gap-6">
        <div className="md:col-span-2 space-y-4">
          <div className="bg-white p-6 rounded-2xl shadow-sm border">
            <h3 className="font-bold mb-3">Delivery Address</h3>
            <p className="font-medium">{order.address.fullName}</p>
            <p className="text-sm text-gray-600">{order.address.phone}</p>
            <p className="text-sm mt-2">{order.address.addressLine}</p>
            <p className="text-sm">{order.address.city} {order.address.postalCode ?? ""}</p>
          </div>

          <div className="bg-white p-6 rounded-2xl shadow-sm border">
            <h3 className="font-bold mb-3">Items to Deliver</h3>
            <div className="space-y-2">
              {order.items.map((i) => (
                <div key={i.id} className="flex justify-between text-sm border-b pb-2 last:border-0">
                  <span>{i.product.name} ({i.unitLabel ?? `x ${i.quantity}`})</span>
                  <span>Rs. {(i.price * i.quantity).toFixed(2)}</span>
                </div>
              ))}
            </div>
            <div className="border-t mt-3 pt-3 font-bold flex justify-between">
              <span>Total</span><span>Rs. {order.total.toFixed(2)}</span>
            </div>
            <p className="text-xs text-gray-500 mt-2">Payment: {order.paymentMethod} ({order.paymentStatus})</p>
          </div>

          <OrderChat orderId={order.id} sender="PARTNER" />
        </div>

        <div className="space-y-4">
          <DeliveryOrderActions orderId={order.id} currentStatus={order.status} />
          {order.status !== "DELIVERED" && order.status !== "CANCELLED" && (
            <Link
              href="/delivery/scan"
              className="block text-center bg-white border border-blue-600 text-blue-700 hover:bg-blue-50 py-2.5 rounded-lg text-sm font-medium"
            >
              Scan parcel QR to update status
            </Link>
          )}
        </div>
      </div>
    </main>
  );
}