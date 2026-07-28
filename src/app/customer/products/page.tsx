import Link from "next/link";
import Image from "next/image";
import { auth } from "@/auth";
import { prisma } from "@/services/prisma";
import { formatRs } from "@/utils/format";
import { fuzzyFilter } from "@/utils/fuzzy";
import { formatQuantity } from "@/utils/unit";
import WishlistHeart from "@/components/WishlistHeart";

type SearchParams = Promise<{ category?: string; q?: string }>;

export default async function ProductsPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const categorySlug = params.category;
  const search = params.q?.trim();

  const session = await auth();
  const categories = await prisma.category.findMany({ orderBy: { name: "asc" } });

  // Fetch all available products (filtered by category if selected), then apply fuzzy search
  const allProducts = await prisma.product.findMany({
    where: {
      isAvailable: true,
      ...(categorySlug ? { category: { slug: categorySlug } } : {}),
    },
    include: { category: true },
    orderBy: { name: "asc" },
  });

  // Apply fuzzy search if query provided, otherwise show all
  const products = search ? fuzzyFilter(allProducts, search) : allProducts;

  // Wishlist lookup
  let wishlistIds = new Set<string>();
  if (session) {
    const customer = await prisma.customer.findUnique({
      where: { userId: session.user.id },
      include: { wishlist: { select: { productId: true } } },
    });
    if (customer) {
      wishlistIds = new Set(customer.wishlist.map(w => w.productId));
    }
  }

  return (
    <main className="px-4 md:px-8 lg:px-12 py-6">
      <div className="flex flex-col md:flex-row gap-6">
        {/* Sidebar */}
        <aside className="md:w-60 shrink-0">
          <div className="bg-white rounded-xl border p-4 sticky top-32">
            <h3 className="font-bold mb-3 text-emerald-700 border-l-4 border-emerald-600 pl-2">Grocery Categories</h3>
            <div className="space-y-1">
              <Link href="/customer/products" className={`block px-3 py-2 rounded-lg text-sm ${!categorySlug ? "bg-emerald-600 text-white font-medium" : "hover:bg-emerald-50"}`}>
                All Items
              </Link>
              {categories.map((cat) => (
                <Link key={cat.id} href={`/customer/products?category=${cat.slug}`}
                  className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm ${categorySlug === cat.slug ? "bg-emerald-600 text-white font-medium" : "hover:bg-emerald-50"}`}>
                  <span className="w-6 h-6 rounded-full overflow-hidden bg-gray-100 shrink-0 relative">
                    {cat.imageUrl && <Image src={cat.imageUrl} alt="" fill className="object-cover" sizes="24px" />}
                  </span>
                  {cat.name}
                </Link>
              ))}
            </div>
          </div>
        </aside>

        {/* Main */}
        <div className="flex-1">
          <div className="bg-gradient-to-r from-emerald-50 to-green-100 rounded-xl p-6 mb-6 border-l-4 border-yellow-400">
            <h2 className="text-2xl md:text-3xl font-bold text-emerald-800 mb-2">
              {search ? `Search: "${search}"` : categorySlug ? categories.find(c => c.slug === categorySlug)?.name : "Online Grocery Sri Lanka"}
            </h2>
            <p className="text-sm text-gray-600">
              Shop {products.length}+ grocery items at the best prices in Sri Lanka. Fast home delivery on fresh produce &amp; essentials.
            </p>
          </div>

          {products.length === 0 ? (
            <div className="bg-white p-12 rounded-2xl text-center text-gray-500 border">
              No products found.
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-3">
              {products.map((p, idx) => {
                const now = new Date();
                const onSale = p.salePrice !== null && (!p.saleEndsAt || p.saleEndsAt > now);
                const outOfStock = p.stock <= 0;
                return (
                  <div key={p.id} className="bg-white rounded-xl shadow-sm border hover:shadow-lg transition overflow-hidden group relative">
                    {onSale ? (
                      <span className="absolute top-2 left-2 z-10 bg-orange-500 text-white text-xs font-bold px-2 py-0.5 rounded">
                        Sale
                      </span>
                    ) : idx < 5 ? (
                      <span className="absolute top-2 left-2 z-10 bg-yellow-400 text-emerald-900 text-xs font-bold px-2 py-0.5 rounded">
                        Top Choice
                      </span>
                    ) : null}
                    {outOfStock && (
                      <span className="absolute top-2 right-10 z-10 bg-gray-800 text-white text-xs font-bold px-2 py-0.5 rounded">
                        Out of stock
                      </span>
                    )}
                    {session && <WishlistHeart productId={p.id} initiallyInList={wishlistIds.has(p.id)} />}
                    <Link href={`/customer/products/${p.id}`}>
                      <div className="aspect-square relative bg-gray-50 overflow-hidden">
                        {p.imageUrl && (
                          <Image src={p.imageUrl} alt={p.name} fill className={`object-cover group-hover:scale-110 transition-transform duration-300 ${outOfStock ? "opacity-50" : ""}`} sizes="200px" />
                        )}
                      </div>
                      <div className="p-3">
                        <p className="text-xs text-gray-500 uppercase tracking-wide">{p.category.name}</p>
                        <h3 className="font-semibold text-sm mb-1 line-clamp-2 mt-1 group-hover:text-emerald-700">{p.name}</h3>
                        <p className="text-xs text-gray-400 mb-2">
                          {p.sellByWeight ? `from ${formatQuantity(p, p.minQuantity ?? 1)}` : `per ${p.unit}`}
                        </p>
                        {onSale ? (
                          <div className="flex items-baseline gap-2">
                            <p className="text-orange-600 font-bold text-lg">{formatRs(p.salePrice!)}</p>
                            <p className="text-gray-400 text-xs line-through">{formatRs(p.price)}</p>
                          </div>
                        ) : (
                          <p className="text-emerald-700 font-bold text-lg">{formatRs(p.price)}</p>
                        )}
                      </div>
                    </Link>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </main>
  );
}