import { prisma } from "@/services/prisma";
import ProductForm from "@/components/ProductForm";

export default async function NewProductPage() {
  const categories = await prisma.category.findMany({ orderBy: { name: "asc" } });
  return (
    <main className="max-w-2xl mx-auto px-6 py-8">
      <h2 className="text-3xl font-bold mb-6">Add Product</h2>
      <ProductForm categories={categories} />
    </main>
  );
}