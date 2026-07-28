import { notFound } from "next/navigation";
import { prisma } from "@/services/prisma";
import ProductForm from "@/components/ProductForm";

type Params = Promise<{ id: string }>;

export default async function EditProductPage({ params }: { params: Params }) {
  const { id } = await params;
  const [product, categories] = await Promise.all([
    prisma.product.findUnique({ where: { id } }),
    prisma.category.findMany({ orderBy: { name: "asc" } }),
  ]);
  if (!product) notFound();

  return (
    <main className="max-w-2xl mx-auto px-6 py-8">
      <h2 className="text-3xl font-bold mb-6">Edit Product</h2>
      <ProductForm categories={categories} product={product} />
    </main>
  );
}