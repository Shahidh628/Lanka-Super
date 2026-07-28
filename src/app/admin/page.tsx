import Link from "next/link";
import { prisma } from "@/services/prisma";

export default async function AdminDashboard() {
  const [totalOrders, totalCustomers, totalProducts, pendingOrders, deliveredOrders, openComplaints, earnings] =
    await Promise.all([
      prisma.order.count(),
      prisma.customer.count(),
      prisma.product.count(),
      prisma.order.count({ where: { status: "PENDING" } }),
      prisma.order.count({ where: { status: "DELIVERED" } }),
      prisma.complaint.count({ where: { status: "OPEN" } }),
      prisma.order.aggregate({ _sum: { total: true }, where: { status: "DELIVERED" } }),
    ]);

  return (
    <main className="max-w-7xl mx-auto px-6 py-8">
      <h2 className="text-3xl font-bold mb-6">Dashboard Overview</h2>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <Stat label="Total Orders" value={totalOrders.toString()} />
        <Stat label="Customers" value={totalCustomers.toString()} />
        <Stat label="Products" value={totalProducts.toString()} />
        <Stat label="Earnings" value={`Rs. ${(earnings._sum.total ?? 0).toFixed(2)}`} highlight />
        <Stat label="Pending Orders" value={pendingOrders.toString()} warning />
        <Stat label="Delivered" value={deliveredOrders.toString()} />
        <Stat label="Open Complaints" value={openComplaints.toString()} warning={openComplaints > 0} />
      </div>

      <h3 className="text-xl font-bold mb-4">Quick Actions</h3>
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <QuickAction href="/admin/products" title="Manage Products" desc="Add, edit, or remove products" />
        <QuickAction href="/admin/orders" title="View Orders" desc="See all customer orders" />
        <QuickAction href="/admin/partners" title="Delivery Partners" desc="Manage delivery riders" />
        <QuickAction href="/admin/complaints" title="Complaints" desc="Customer issue reports" />
      </div>
    </main>
  );
}

function Stat({ label, value, highlight, warning }: { label: string; value: string; highlight?: boolean; warning?: boolean }) {
  const color = highlight ? "text-emerald-700" : warning ? "text-orange-600" : "text-gray-900";
  return (
    <div className="bg-white p-5 rounded-xl shadow-sm border">
      <p className="text-sm text-gray-500">{label}</p>
      <p className={`text-2xl font-bold mt-1 ${color}`}>{value}</p>
    </div>
  );
}

function QuickAction({ href, title, desc }: { href: string; title: string; desc: string }) {
  return (
    <Link href={href} className="bg-white p-6 rounded-xl shadow-sm border hover:shadow-md transition">
      <h3 className="font-semibold text-lg mb-1">{title}</h3>
      <p className="text-sm text-gray-500">{desc}</p>
    </Link>
  );
}