import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/services/prisma";
import { formatRs } from "@/utils/format";
import AddToCartButton from "@/components/AddToCartButton";

type Params = Promise<{ id: string }>;

export default async function PublicProductDetail({ params }: { params: Params }) {
  const { id } = await params;
  const session = await auth();
  const product = await prisma.product.findUnique({
    where: { id },
    include: { category: true },
  });
  if (!product) notFound();

  return (
    <main className="max-w-4xl mx-auto px-6 py-8">
      <Link href="/shop" className="text-emerald-700 hover:underline mb-4 inline-block">&larr; Back to shop</Link>
      <div className="bg-white rounded-2xl shadow-sm border overflow-hidden grid md:grid-cols-2 gap-0">
        <div className="aspect-square relative bg-gray-100">
          {product.imageUrl && <Image src={product.imageUrl} alt={product.name} fill className="object-cover" sizes="500px" />}
        </div>
        <div className="p-8">
          <p className="text-sm text-emerald-700 mb-2 uppercase tracking-wide">{product.category.name}</p>
          <h1 className="text-3xl font-bold mb-2">{product.name}</h1>
          <p className="text-gray-600 mb-4">{product.description}</p>
          <p className="text-3xl font-bold text-emerald-700 mb-1">{formatRs(product.price)}</p>
          <p className="text-sm text-gray-500 mb-6">per {product.unit}</p>
          <p className={`text-sm mb-6 ${product.stock > 0 ? "text-green-600" : "text-red-600"}`}>
            {product.stock > 0 ? `In stock (${product.stock} ${product.unit})` : "Out of stock"}
          </p>

          {session ? (
            <AddToCartButton productId={product.id} disabled={product.stock === 0} />
          ) : (
            <div className="space-y-3">
              <div className="bg-yellow-50 border-2 border-yellow-300 rounded-xl p-4">
                <p className="font-semibold text-yellow-900 mb-1">&#128274; Sign in to buy</p>
                <p className="text-sm text-yellow-800">Create an account or sign in to add products to your cart and place orders.</p>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Link href={`/login?next=/shop/${product.id}`} className="bg-emerald-600 hover:bg-emerald-700 text-white py-3 rounded-lg text-center font-medium">
                  Sign in
                </Link>
                <Link href="/register" className="border-2 border-emerald-600 text-emerald-700 hover:bg-emerald-50 py-3 rounded-lg text-center font-medium">
                  Create account
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}