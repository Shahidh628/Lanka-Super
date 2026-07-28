import Link from "next/link";
import Image from "next/image";
import { prisma } from "@/services/prisma";
import { formatRs } from "@/utils/format";

export const metadata = { title: "On Sale - Lanka Super" };

export default async function OnSalePage() {
  const now = new Date();
  const products = await prisma.product.findMany({
    where: {
      isAvailable: true,
      salePrice: { not: null },
      OR: [
        { saleEndsAt: null },
        { saleEndsAt: { gt: now } },
      ],
    },
    include: { category: true },
    orderBy: { createdAt: "desc" },
  });

  return (
    <main className="max-w-7xl mx-auto px-4 py-6">
      <div className="bg-gradient-to-r from-orange-500 to-red-500 text-white rounded-2xl p-8 mb-6">
        <h1 className="text-4xl font-bold mb-2">&#127991; On Sale</h1>
        <p className="text-orange-50">Limited time offers - shop now and save big!</p>
      </div>

      {products.length === 0 ? (
        <div className="bg-white p-12 rounded-2xl border text-center">
          <div className="text-6xl mb-3">&#128276;</div>
          <p className="text-gray-700 mb-2 text-lg font-medium">No active sales right now</p>
          <p className="text-sm text-gray-500 mb-6">Check back soon for amazing deals!</p>
          <Link href="/shop" className="inline-block bg-emerald-600 hover:bg-emerald-700 text-white px-6 py-2 rounded-lg">
            Browse all products
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {products.map((p) => {
            const discount = Math.round(((p.price - p.salePrice!) / p.price) * 100);
            return (
              <Link key={p.id} href={`/shop/${p.id}`}
                className="bg-white rounded-xl shadow-sm border hover:shadow-lg transition overflow-hidden group relative">
                <span className="absolute top-2 left-2 z-10 bg-red-600 text-white text-xs font-bold px-2 py-0.5 rounded">
                  -{discount}% OFF
                </span>
                {p.saleEndsAt && (
                  <span className="absolute top-2 right-2 z-10 bg-black/70 text-white text-xs px-2 py-0.5 rounded">
                    Ends {new Date(p.saleEndsAt).toLocaleDateString()}
                  </span>
                )}
                <div className="aspect-square relative bg-gray-50 overflow-hidden">
                  {p.imageUrl && (
                    <Image src={p.imageUrl} alt={p.name} fill className="object-cover group-hover:scale-110 transition-transform duration-300" sizes="200px" />
                  )}
                </div>
                <div className="p-3">
                  <p className="text-xs text-gray-600 uppercase tracking-wide">{p.category.name}</p>
                  <h3 className="font-semibold text-sm mb-1 line-clamp-2 mt-1 text-gray-900 group-hover:text-emerald-700">{p.name}</h3>
                  <div className="flex items-baseline gap-2">
                    <p className="text-red-600 font-bold text-lg">{formatRs(p.salePrice!)}</p>
                    <p className="text-gray-400 line-through text-xs">{formatRs(p.price)}</p>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </main>
  );
}