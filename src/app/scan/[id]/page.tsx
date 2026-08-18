import { redirect, notFound } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/services/prisma";
import ScanConfirmClient from "@/components/ScanConfirmClient";

type Params = Promise<{ id: string }>;
type SearchParams = Promise<{ st?: string }>;

export default async function ScanOrderPage({ params, searchParams }: { params: Params; searchParams: SearchParams }) {
  const { id } = await params;
  const { st } = await searchParams;
  const session = await auth();
  if (!session) redirect(`/login?callbackUrl=/scan/${id}`);

  if (session.user.role !== "ADMIN" && session.user.role !== "DELIVERY_PARTNER") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
        <div className="bg-white p-8 rounded-2xl shadow-sm border text-center max-w-sm">
          <p className="text-red-600 font-medium">Only admin or delivery staff accounts can scan orders.</p>
        </div>
      </div>
    );
  }

  const order = await prisma.order.findUnique({
    where: { id },
    include: { deliveryPartner: { include: { user: true } }, address: true },
  });
  if (!order) notFound();

  let unassigned = false;
  if (session.user.role === "DELIVERY_PARTNER") {
    const partner = await prisma.deliveryPartner.findUnique({ where: { userId: session.user.id } });
    if (!partner) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
          <div className="bg-white p-8 rounded-2xl shadow-sm border text-center max-w-sm">
            <p className="text-red-600 font-medium">Delivery partner profile not found.</p>
          </div>
        </div>
      );
    }
    if (order.deliveryPartnerId && order.deliveryPartnerId !== partner.id) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
          <div className="bg-white p-8 rounded-2xl shadow-sm border text-center max-w-sm">
            <p className="text-red-600 font-medium">This order is already assigned to another delivery partner.</p>
          </div>
        </div>
      );
    }
    unassigned = !order.deliveryPartnerId;
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4 py-10">
      <div className="bg-white p-8 rounded-2xl shadow-sm border max-w-sm w-full text-center space-y-4">
        <p className="text-xs uppercase tracking-wide text-gray-400 font-medium">Order Scan</p>
        <h1 className="text-2xl font-bold text-gray-900">#{order.orderNumber}</h1>
        <p className="text-sm text-gray-600">
          Current status: <span className="font-semibold">{order.status.replace(/_/g, " ")}</span>
        </p>
        <p className="text-xs text-gray-500">{order.address.city}</p>
        {unassigned && (
          <p className="text-xs bg-blue-50 text-blue-700 border border-blue-200 rounded-lg px-3 py-2">
            This parcel isn&apos;t assigned to a rider yet — confirming below will assign it to you.
          </p>
        )}
        <ScanConfirmClient orderId={order.id} currentStatus={order.status} scanToken={st} />
      </div>
    </div>
  );
}
