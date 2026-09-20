import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/services/prisma";
import OrderChat from "@/components/OrderChat";
import ReportIssueForm from "@/components/ReportIssueForm";
import TrackingMap from "@/components/TrackingMap";

type Params = Promise<{ id: string }>;

const STATUS_STEPS = ["PENDING", "CONFIRMED", "PREPARING", "OUT_FOR_DELIVERY", "DELIVERED"];

// The underlying order status is still "DELIVERED" everywhere (admin, rider, DB) - this is
// purely how it's labeled to the customer, since "Received" reads more naturally from their side.
const STEP_LABELS: Record<string, string> = { DELIVERED: "RECEIVED" };

export default async function CustomerOrderPage({ params }: { params: Params }) {
  const { id } = await params;
  const session = await auth();
  if (!session) redirect("/login");

  const order = await prisma.order.findUnique({
    where: { id },
    include: {
      address: true,
      items: { include: { product: true } },
      deliveryPartner: { include: { user: true } },
      customer: true,
    },
  });
  if (!order) notFound();

  const customer = await prisma.customer.findUnique({ where: { userId: session.user.id } });
  if (!customer || order.customerId !== customer.id) {
    return <div className="p-8 text-red-600">This is not your order.</div>;
  }

  const currentStep = STATUS_STEPS.indexOf(order.status);
  const showMap = order.status === "OUT_FOR_DELIVERY" && order.address.latitude && order.address.longitude;

  return (
    <main className="max-w-4xl mx-auto px-6 py-8">
      <Link href="/customer/orders" className="text-emerald-700 hover:underline mb-4 inline-block">Back to orders</Link>
      <h2 className="text-3xl font-bold mb-2">Order #{order.orderNumber}</h2>
      <p className="text-gray-500 mb-6">{new Date(order.createdAt).toLocaleString()}</p>

      {order.status !== "CANCELLED" && (
        <div className="bg-white p-6 rounded-2xl shadow-sm border mb-6">
          <div className="flex justify-between items-center">
            {STATUS_STEPS.map((s, i) => (
              <div key={s} className="flex-1 flex flex-col items-center text-center">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold ${
                  i <= currentStep ? "bg-emerald-600 text-white" : "bg-gray-200 text-gray-400"
                }`}>{i + 1}</div>
                <p className={`text-xs mt-1 ${i <= currentStep ? "text-emerald-700 font-medium" : "text-gray-400"}`}>
                  {(STEP_LABELS[s] ?? s).replace(/_/g, " ")}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {showMap && (
        <div className="bg-white p-6 rounded-2xl shadow-sm border mb-6">
          <h3 className="font-bold mb-3">Live Tracking</h3>
          <TrackingMap orderId={order.id} customerLat={order.address.latitude!} customerLng={order.address.longitude!} vehicleType={order.deliveryPartner?.vehicleType} />
          <p className="text-xs text-gray-500 mt-2">Map updates every 5 seconds</p>
        </div>
      )}

      {order.status === "OUT_FOR_DELIVERY" && order.otp && (
        <div className="bg-orange-50 border-2 border-orange-300 p-6 rounded-2xl mb-6 text-center">
          <p className="text-sm text-orange-800 mb-2">Your delivery OTP - give this to the rider on arrival:</p>
          <p className="text-5xl font-bold tracking-widest font-mono text-orange-900">{order.otp}</p>
        </div>
      )}

      <div className="grid md:grid-cols-3 gap-6">
        <div className="md:col-span-2 space-y-4">
          <div className="bg-white p-6 rounded-2xl shadow-sm border">
            <h3 className="font-bold mb-3">Items</h3>
            <div className="space-y-2">
              {order.items.map((i) => (
                <div key={i.id} className="flex justify-between text-sm border-b pb-2 last:border-0">
                  <span>{i.product.name} ({i.unitLabel ?? `x ${i.quantity}`})</span>
                  <span>Rs. {(i.price * i.quantity).toFixed(2)}</span>
                </div>
              ))}
            </div>
            <div className="border-t mt-3 pt-3 text-sm space-y-1">
              <div className="flex justify-between"><span>Subtotal</span><span>Rs. {order.subtotal.toFixed(2)}</span></div>
              <div className="flex justify-between"><span>Delivery</span><span>Rs. {order.deliveryFee.toFixed(2)}</span></div>
              <div className="flex justify-between font-bold pt-1"><span>Total</span><span>Rs. {order.total.toFixed(2)}</span></div>
            </div>
          </div>

          {order.deliveryPartner && <OrderChat orderId={order.id} sender="CUSTOMER" />}
        </div>

        <div className="space-y-4">
          {order.deliveryPartner ? (
            <div className="bg-white p-6 rounded-2xl shadow-sm border">
              <h3 className="font-bold mb-2">Delivery Partner</h3>
              <p className="font-medium">{order.deliveryPartner.user.name}</p>
              <p className="text-sm text-gray-600">{order.deliveryPartner.user.phone ?? "-"}</p>
              <p className="text-xs text-gray-500 mt-2">{order.deliveryPartner.vehicleType}</p>
            </div>
          ) : (
            <div className="bg-yellow-50 p-4 rounded-xl text-sm text-yellow-800">
              Delivery partner not yet assigned
            </div>
          )}

          <div className="bg-white p-6 rounded-2xl shadow-sm border">
            <h3 className="font-bold mb-2">Delivery Address</h3>
            <p className="text-sm">{order.address.fullName}</p>
            <p className="text-sm text-gray-600">{order.address.phone}</p>
            <p className="text-sm text-gray-600">{order.address.addressLine}, {order.address.city}</p>
          </div>

          <ReportIssueForm orderId={order.id} />
        </div>
      </div>
    </main>
  );
}