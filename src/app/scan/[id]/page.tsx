import Link from "next/link";
import { redirect, notFound } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/services/prisma";
import ScanConfirmClient from "@/components/ScanConfirmClient";

type Params = Promise<{ id: string }>;
type SearchParams = Promise<{ st?: string }>;
type Role = "ADMIN" | "DELIVERY_PARTNER";

// This page is reached straight from a QR scan, outside the admin sidebar / rider top bar
// layouts (it's not nested under /admin or /delivery), so without its own header a rider or
// admin who just confirmed a scan has no way back except the browser's back button. This
// gives them the same "back to dashboard" / "scan another parcel" links those layouts have,
// styled to match whichever role is viewing it.
function ScanHeader({ role }: { role: Role }) {
  const isAdmin = role === "ADMIN";
  const dashboardHref = isAdmin ? "/admin" : "/delivery";
  const dashboardLabel = isAdmin ? "Dashboard" : "My Orders";
  const scanHref = isAdmin ? "/admin/scan" : "/delivery/scan";
  const colorClasses = isAdmin
    ? "bg-emerald-700 text-white"
    : "bg-gradient-to-r from-blue-700 to-blue-800 text-white";
  const hoverClasses = isAdmin ? "hover:bg-emerald-800" : "hover:bg-blue-600/60";

  return (
    <nav className={`${colorClasses} sticky top-0 z-30 shadow-md`}>
      <div className="max-w-3xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
        <Link href={dashboardHref} className={`text-sm font-medium px-3 py-1.5 rounded-lg transition ${hoverClasses}`}>
          &larr; {dashboardLabel}
        </Link>
        <Link href={scanHref} className={`text-sm font-medium px-3 py-1.5 rounded-lg transition ${hoverClasses}`}>
          Scan Another Parcel
        </Link>
      </div>
    </nav>
  );
}

function ScanShell({ role, children }: { role: Role; children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-gray-50">
      <ScanHeader role={role} />
      <div className="flex items-center justify-center px-4 py-10">{children}</div>
    </div>
  );
}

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

  const role = session.user.role as Role;

  const order = await prisma.order.findUnique({
    where: { id },
    include: { deliveryPartner: { include: { user: true } }, address: true },
  });
  if (!order) notFound();

  let unassigned = false;
  if (role === "DELIVERY_PARTNER") {
    const partner = await prisma.deliveryPartner.findUnique({ where: { userId: session.user.id } });
    if (!partner) {
      return (
        <ScanShell role={role}>
          <div className="bg-white p-8 rounded-2xl shadow-sm border text-center max-w-sm w-full">
            <p className="text-red-600 font-medium">Delivery partner profile not found.</p>
          </div>
        </ScanShell>
      );
    }
    if (order.deliveryPartnerId && order.deliveryPartnerId !== partner.id) {
      return (
        <ScanShell role={role}>
          <div className="bg-white p-8 rounded-2xl shadow-sm border text-center max-w-sm w-full">
            <p className="text-red-600 font-medium">This order is already assigned to another delivery partner.</p>
          </div>
        </ScanShell>
      );
    }
    unassigned = !order.deliveryPartnerId;
  }

  return (
    <ScanShell role={role}>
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
    </ScanShell>
  );
}
