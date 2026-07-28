import Link from "next/link";
import Image from "next/image";
import { prisma } from "@/services/prisma";
import DeleteProductButton from "@/components/DeleteProductButton";

export default async function AdminProductsPage() {
  const products = await prisma.product.findMany({
    include: { category: true },
    orderBy: { createdAt: "desc" },
  });

  const now = new Date();

  return (
    <main className="max-w-7xl mx-auto px-6 py-8">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-3xl font-bold text-gray-900">Products ({products.length})</h2>
        <Link href="/admin/products/new" className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-medium">
          + Add Product
        </Link>
      </div>

      <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-50 border-b">
            <tr className="text-left text-sm text-gray-700">
              <th className="px-4 py-3">Image</th>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3">Price</th>
              <th className="px-4 py-3">Stock</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {products.map((p) => {
              const onSale = p.salePrice !== null && (!p.saleEndsAt || p.saleEndsAt > now);
              return (
                <tr key={p.id} className="border-b text-sm text-gray-900">
                  <td className="px-4 py-3">
                    <div className="w-12 h-12 relative bg-gray-100 rounded overflow-hidden">
                      {p.imageUrl && <Image src={p.imageUrl} alt={p.name} fill className="object-cover" sizes="48px" />}
                    </div>
                  </td>
                  <td className="px-4 py-3 font-medium">
                    {p.name}
                    {onSale && <span className="ml-2 inline-block bg-orange-100 text-orange-700 text-xs px-2 py-0.5 rounded font-bold">SALE</span>}
                  </td>
                  <td className="px-4 py-3 text-gray-600">{p.category.name}</td>
                  <td className="px-4 py-3">
                    {onSale ? (
                      <div>
                        <span className="text-orange-600 font-bold">Rs. {p.salePrice!.toFixed(2)}</span>
                        <span className="text-gray-400 line-through text-xs ml-1">Rs. {p.price.toFixed(2)}</span>
                      </div>
                    ) : (
                      <span>Rs. {p.price.toFixed(2)}</span>
                    )}
                  </td>
                  <td className={`px-4 py-3 ${p.stock < 10 ? "text-orange-600 font-medium" : ""}`}>{p.stock} {p.unit}</td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-1 rounded-full text-xs ${p.isAvailable ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-600"}`}>
                      {p.isAvailable ? "Available" : "Hidden"}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex gap-2">
                      <Link href={`/admin/products/${p.id}`} className="text-emerald-700 hover:underline text-sm">Edit</Link>
                      <DeleteProductButton id={p.id} />
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </main>
  );
}