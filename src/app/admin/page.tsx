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
      <div className="mb-8">
        <h2 className="text-2xl md:text-3xl font-bold text-slate-900">Dashboard Overview</h2>
        <p className="text-sm text-slate-500 mt-1">A snapshot of orders, sales, and store activity.</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-10">
        <Stat label="Total Orders" value={totalOrders.toString()} href="/admin/orders" accent="border-t-slate-300" />
        <Stat label="Customers" value={totalCustomers.toString()} accent="border-t-slate-300" />
        <Stat label="Products" value={totalProducts.toString()} href="/admin/products" accent="border-t-slate-300" />
        <Stat label="Earnings" value={`Rs. ${(earnings._sum.total ?? 0).toFixed(2)}`} highlight href="/admin/orders?status=DELIVERED" accent="border-t-emerald-500" />
        <Stat label="Pending Orders" value={pendingOrders.toString()} warning href="/admin/orders?status=PENDING" accent="border-t-orange-400" />
        <Stat label="Delivered" value={deliveredOrders.toString()} href="/admin/orders?status=DELIVERED" accent="border-t-emerald-500" />
        <Stat label="Open Complaints" value={openComplaints.toString()} warning={openComplaints > 0} href="/admin/complaints" accent={openComplaints > 0 ? "border-t-red-400" : "border-t-slate-300"} />
      </div>

      <h3 className="text-lg font-bold text-slate-900 mb-4">Quick Actions</h3>
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <QuickAction href="/admin/products" title="Manage Products" desc="Add, edit, or remove products" />
        <QuickAction href="/admin/orders" title="View Orders" desc="See all customer orders" />
        <QuickAction href="/admin/partners" title="Delivery Partners" desc="Manage delivery riders" />
        <QuickAction href="/admin/complaints" title="Complaints" desc="Customer issue reports" />
      </div>
    </main>
  );
}

function Stat({ label, value, highlight, warning, href, accent }: { label: string; value: string; highlight?: boolean; warning?: boolean; href?: string; accent: string }) {
  const color = highlight ? "text-emerald-700" : warning ? "text-orange-600" : "text-slate-900";
  const body = (
    <>
      <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">{label}</p>
      <p className={`text-2xl font-bold mt-1.5 ${color}`}>{value}</p>
    </>
  );
  const classes = `block bg-white p-5 rounded-xl shadow-sm border border-slate-200 border-t-4 ${accent} transition`;
  if (href) {
    return (
      <Link href={href} className={`${classes} hover:shadow-md hover:-translate-y-0.5`}>
        {body}
      </Link>
    );
  }
  return <div className={classes}>{body}</div>;
}

function QuickAction({ href, title, desc }: { href: string; title: string; desc: string }) {
  return (
    <Link href={href} className="group bg-white p-6 rounded-xl shadow-sm border border-slate-200 hover:shadow-md hover:border-emerald-300 transition">
      <h3 className="font-semibold text-base text-slate-900 group-hover:text-emerald-700 transition">{title}</h3>
      <p className="text-sm text-slate-500 mt-1">{desc}</p>
    </Link>
  );
}
