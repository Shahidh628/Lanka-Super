import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/services/prisma";
import { generateOrderQrDataUrl } from "@/services/qr";
import AdminOrderActions from "@/components/AdminOrderActions";

type Params = Promise<{ id: string }>;

export default async function AdminOrderDetail({ params }: { params: Params }) {
  const { id } = await params;
  const order = await prisma.order.findUnique({
    where: { id },
    include: {
      customer: { include: { user: true } },
      address: true,
      items: { include: { product: true } },
      deliveryPartner: { include: { user: true } },
    },
  });
  if (!order) notFound();

  const availablePartners = await prisma.deliveryPartner.findMany({
    where: { isAvailable: true },
    include: { user: true },
  });

  const qrDataUrl = await generateOrderQrDataUrl(order.id);

  return (
    <main className="max-w-5xl mx-auto px-6 py-8">
      <Link href="/admin/orders" className="text-emerald-700 hover:underline mb-4 inline-block">Back to orders</Link>
      <h2 className="text-3xl font-bold mb-2">Order #{order.orderNumber}</h2>
      <p className="text-gray-500 mb-6">{new Date(order.createdAt).toLocaleString()}</p>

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

          <div className="bg-white p-6 rounded-2xl shadow-sm border">
            <h3 className="font-bold mb-3">Delivery Address</h3>
            <p className="text-sm">{order.address.fullName} · {order.address.phone}</p>
            <p className="text-sm text-gray-600">{order.address.addressLine}, {order.address.city} {order.address.postalCode ?? ""}</p>
          </div>
        </div>

        <div className="space-y-4">
          <div className="bg-white p-6 rounded-2xl shadow-sm border">
            <h3 className="font-bold mb-3">Customer</h3>
            <p className="text-sm">{order.customer.user.name}</p>
            <p className="text-sm text-gray-600">{order.customer.user.email}</p>
            <p className="text-sm text-gray-600">{order.customer.user.phone ?? "-"}</p>
          </div>

          <AdminOrderActions
            orderId={order.id}
            currentStatus={order.status}
            currentPartnerId={order.deliveryPartnerId}
            partners={availablePartners.map((p) => ({ id: p.id, name: p.user.name }))}
            paymentMethod={order.paymentMethod}
            paymentStatus={order.paymentStatus}
          />

          {order.status !== "DELIVERED" && order.status !== "CANCELLED" && (
            <div className="bg-white p-6 rounded-2xl shadow-sm border text-center">
              <h3 className="font-bold mb-3">Parcel QR Label</h3>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={qrDataUrl} alt={`QR code for order ${order.orderNumber}`} className="mx-auto w-40 h-40" />
              <p className="text-xs text-gray-500 mt-2">
                Scanning this advances the order to its next status automatically.
              </p>
              <Link
                href={`/admin/orders/${order.id}/label`}
                target="_blank"
                className="inline-block mt-3 text-sm text-emerald-700 hover:underline"
              >
                Print label
              </Link>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}