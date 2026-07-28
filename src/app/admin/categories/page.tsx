import Link from "next/link";
import Image from "next/image";
import { prisma } from "@/services/prisma";
import CategoryActions from "@/components/CategoryActions";
import AddCategoryForm from "@/components/AddCategoryForm";

export default async function AdminCategoriesPage() {
  const categories = await prisma.category.findMany({
    include: { _count: { select: { products: true } } },
    orderBy: { name: "asc" },
  });

  return (
    <main className="max-w-5xl mx-auto px-6 py-8">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-3xl font-bold text-gray-900">Categories ({categories.length})</h2>
      </div>

      <AddCategoryForm />

      <div className="bg-white rounded-xl shadow-sm border overflow-hidden mt-6">
        <table className="w-full">
          <thead className="bg-gray-50 border-b">
            <tr className="text-left text-sm text-gray-700">
              <th className="px-4 py-3">Image</th>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Slug</th>
              <th className="px-4 py-3">Products</th>
              <th className="px-4 py-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {categories.map((c) => (
              <tr key={c.id} className="border-b text-sm text-gray-900">
                <td className="px-4 py-3">
                  <span className="block w-10 h-10 rounded-lg overflow-hidden bg-gray-100 relative">
                    {c.imageUrl && <Image src={c.imageUrl} alt="" fill className="object-cover" sizes="40px" />}
                  </span>
                </td>
                <td className="px-4 py-3 font-medium">{c.name}</td>
                <td className="px-4 py-3 text-gray-600 font-mono text-xs">{c.slug}</td>
                <td className="px-4 py-3">{c._count.products}</td>
                <td className="px-4 py-3">
                  <CategoryActions category={c} hasProducts={c._count.products > 0} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </main>
  );
}