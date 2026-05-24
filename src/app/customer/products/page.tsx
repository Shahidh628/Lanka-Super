import Link from "next/link";
import Image from "next/image";
import { prisma } from "@/lib/prisma";

type SearchParams = Promise<{ category?: string; q?: string }>;

export default async function ProductsPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const categorySlug = params.category;
  const search = params.q?.trim();

  const categories = await prisma.category.findMany({ orderBy: { name: "asc" } });

  const products = await prisma.product.findMany({
    where: {
      isAvailable: true,
      ...(categorySlug ? { category: { slug: categorySlug } } : {}),
      ...(search ? { name: { contains: search } } : {}),
    },
    include: { category: true },
    orderBy: { name: "asc" },
  });

  return (
    <main className="max-w-6xl mx-auto px-6 py-8">
      <div className="flex flex-col md:flex-row gap-6">
        {/* Sidebar */}
        <aside className="md:w-56 shrink-0">
          <h3 className="font-bold mb-3">Categories</h3>
          <div className="space-y-1">
            <Link href="/customer/products" className={`block px-3 py-2 rounded-lg ${!categorySlug ? "bg-emerald-100 text-emerald-700 font-medium" : "hover:bg-gray-100"}`}>
              All Products
            </Link>
            {categories.map((cat) => (
              <Link key={cat.id} href={`/customer/products?category=${cat.slug}`}
                className={`block px-3 py-2 rounded-lg ${categorySlug === cat.slug ? "bg-emerald-100 text-emerald-700 font-medium" : "hover:bg-gray-100"}`}>
                {cat.icon} {cat.name}
              </Link>
            ))}
          </div>
        </aside>

        {/* Main */}
        <div className="flex-1">
          <form className="mb-6">
            <input
              name="q"
              defaultValue={search ?? ""}
              placeholder="Search products..."
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none"
            />
            {categorySlug && <input type="hidden" name="category" value={categorySlug} />}
          </form>

          <h2 className="text-2xl font-bold mb-4">
            {search ? `Search: "${search}"` : categorySlug ? categories.find(c => c.slug === categorySlug)?.name : "All Products"}
            <span className="text-sm font-normal text-gray-500 ml-2">({products.length} items)</span>
          </h2>

          {products.length === 0 ? (
            <p className="text-gray-500">No products found.</p>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              {products.map((p) => (
                <Link key={p.id} href={`/customer/products/${p.id}`} className="bg-white rounded-xl shadow-sm border hover:shadow-md transition overflow-hidden">
                  <div className="aspect-square relative bg-gray-100">
                    {p.imageUrl && (
                      <Image src={p.imageUrl} alt={p.name} fill className="object-cover" sizes="200px" />
                    )}
                  </div>
                  <div className="p-3">
                    <h3 className="font-semibold text-sm mb-1 line-clamp-1">{p.name}</h3>
                    <p className="text-xs text-gray-500 mb-2">per {p.unit}</p>
                    <p className="text-emerald-700 font-bold">Rs. {p.price.toFixed(2)}</p>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </main>
  );
}