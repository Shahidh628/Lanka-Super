import Link from "next/link";
import { prisma } from "@/services/prisma";
import AdminProductsTable, { type AdminProductRow } from "@/components/AdminProductsTable";

export default async function AdminProductsPage() {
  const products = await prisma.product.findMany({
    include: { category: true },
    orderBy: { createdAt: "desc" },
  });

  const now = new Date();

  const rows: AdminProductRow[] = products.map((p) => ({
    id: p.id,
    name: p.name,
    imageUrl: p.imageUrl,
    categoryName: p.category.name,
    price: p.price,
    salePrice: p.salePrice,
    onSale: p.salePrice !== null && (!p.saleEndsAt || p.saleEndsAt > now),
    unit: p.unit,
    sellByWeight: p.sellByWeight,
    minQuantity: p.minQuantity,
    stock: p.stock,
    isAvailable: p.isAvailable,
  }));

  return (
    <main className="max-w-7xl mx-auto px-6 py-8">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-3xl font-bold text-gray-900">Products ({products.length})</h2>
        <div className="flex gap-2">
          <Link href="/admin/products/import" className="px-4 py-2 border border-emerald-600 text-emerald-700 hover:bg-emerald-50 rounded-lg font-medium">
            Bulk Upload
          </Link>
          <Link href="/admin/products/new" className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-medium">
            + Add Product
          </Link>
        </div>
      </div>

      <AdminProductsTable products={rows} />
    </main>
  );
}
