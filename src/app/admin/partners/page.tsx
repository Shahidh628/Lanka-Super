import Link from "next/link";
import { prisma } from "@/services/prisma";

export default async function AdminPartnersPage() {
  const partners = await prisma.deliveryPartner.findMany({
    include: { user: true, _count: { select: { orders: true } } },
    orderBy: { createdAt: "desc" },
  });

  return (
    <main className="max-w-7xl mx-auto px-6 py-8">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-3xl font-bold">Delivery Partners ({partners.length})</h2>
        <Link href="/admin/partners/new" className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-medium">
          + Add Partner
        </Link>
      </div>
      <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-50 border-b">
            <tr className="text-left text-sm text-gray-600">
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Email</th>
              <th className="px-4 py-3">Phone</th>
              <th className="px-4 py-3">Vehicle</th>
              <th className="px-4 py-3">License</th>
              <th className="px-4 py-3">Available</th>
              <th className="px-4 py-3">Orders</th>
            </tr>
          </thead>
          <tbody>
            {partners.map((p) => (
              <tr key={p.id} className="border-b text-sm">
                <td className="px-4 py-3 font-medium">{p.user.name}</td>
                <td className="px-4 py-3 text-gray-600">{p.user.email}</td>
                <td className="px-4 py-3">{p.user.phone ?? "-"}</td>
                <td className="px-4 py-3">{p.vehicleType ?? "-"}</td>
                <td className="px-4 py-3 text-xs">{p.licenseNumber ?? "-"}</td>
                <td className="px-4 py-3">
                  <span className={`px-2 py-1 rounded-full text-xs ${p.isAvailable ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-600"}`}>
                    {p.isAvailable ? "Yes" : "No"}
                  </span>
                </td>
                <td className="px-4 py-3">{p._count.orders}</td>
              </tr>
            ))}
            {partners.length === 0 && (
              <tr><td colSpan={7} className="px-4 py-8 text-center text-gray-500">No delivery partners</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </main>
  );
}