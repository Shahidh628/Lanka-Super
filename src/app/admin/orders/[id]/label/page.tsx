import { notFound } from "next/navigation";
import { prisma } from "@/services/prisma";
import { generateOrderQrDataUrl } from "@/services/qr";
import PrintButton from "@/components/PrintButton";

type Params = Promise<{ id: string }>;

export default async function OrderLabelPage({ params }: { params: Params }) {
  const { id } = await params;
  const order = await prisma.order.findUnique({
    where: { id },
    include: { address: true },
  });
  if (!order) notFound();

  const qrDataUrl = await generateOrderQrDataUrl(order.id);

  return (
    <div className="min-h-screen bg-white flex flex-col items-center py-10 px-4">
      <div className="print:hidden mb-6">
        <PrintButton />
      </div>
      <div className="border-2 border-dashed border-gray-400 rounded-xl p-8 w-full max-w-sm text-center">
        <p className="text-xs uppercase tracking-widest text-gray-500 font-semibold">Lanka Super</p>
        <h1 className="text-2xl font-bold mt-1 mb-4">#{order.orderNumber}</h1>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={qrDataUrl} alt="Order QR code" className="mx-auto w-56 h-56" />
        <div className="mt-4 text-left text-sm space-y-1">
          <p className="font-semibold">{order.address.fullName}</p>
          <p className="text-gray-600">{order.address.phone}</p>
          <p className="text-gray-600">{order.address.addressLine}, {order.address.city} {order.address.postalCode ?? ""}</p>
        </div>
      </div>
    </div>
  );
}
