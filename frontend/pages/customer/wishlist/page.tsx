import Link from "next/link";
import Image from "next/image";
import { auth } from "@/auth";
import { prisma } from "@/services/prisma";
import { redirect } from "next/navigation";
import WishlistItemActions from "@/components/WishlistItemActions";
import { formatRs } from "@/utils/format";

export default async function WishlistPage() {
  const session = await auth();
  if (!session) redirect("/login");

  const customer = await prisma.customer.findUnique({
    where: { userId: session.user.id },
    include: {
      wishlist: {
        include: { product: { include: { category: true } } },
        orderBy: { createdAt: "desc" },
      },
    },
  });

  const items = customer?.wishlist ?? [];

  return (
    <main className="max-w-6xl mx-auto px-6 py-8">
      <h1 className="text-3xl font-bold mb-2">My Wishlist</h1>
      <p className="text-gray-600 mb-6">{items.length} saved item{items.length !== 1 ? "s" : ""}</p>

      {items.length === 0 ? (
        <div className="bg-white p-12 rounded-2xl shadow-sm border text-center">
          <div className="text-6xl mb-4">ðŸ’š</div>
          <p className="text-gray-500 mb-4">Your wishlist is empty</p>
          <p className="text-sm text-gray-400 mb-6">Tap the heart on any product to save it for later</p>
          <Link href="/customer/products" className="inline-block px-6 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700">
            Browse products
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {items.map((w) => (
            <div key={w.id} className="bg-white rounded-xl shadow-sm border hover:shadow-md transition overflow-hidden group">
              <Link href={`/customer/products/${w.product.id}`} className="block">
                <div className="aspect-square relative bg-gray-100 overflow-hidden">
                  {w.product.imageUrl && (
                    <Image src={w.product.imageUrl} alt={w.product.name} fill className="object-cover group-hover:scale-105 transition-transform" sizes="200px" />
                  )}
                </div>
                <div className="p-3">
                  <p className="text-xs text-emerald-700 mb-1">{w.product.category.name}</p>
                  <h3 className="font-semibold text-sm mb-1 line-clamp-1">{w.product.name}</h3>
                  <p className="text-emerald-700 font-bold">{formatRs(w.product.price)}</p>
                </div>
              </Link>
              <WishlistItemActions wishlistId={w.id} productId={w.product.id} stock={w.product.stock} />
            </div>
          ))}
        </div>
      )}
    </main>
  );
}