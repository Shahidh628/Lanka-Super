import Link from "next/link";
import Image from "next/image";
import { prisma } from "@/services/prisma";
import { formatRs } from "@/utils/format";
import { getShopConfig } from "@/services/delivery";
import TopBanner from "@/components/TopBanner";

export default async function HomePage() {
  const categories = await prisma.category.findMany({
    include: { _count: { select: { products: true } } },
  });
  const topProducts = await prisma.product.findMany({
    where: { isAvailable: true, stock: { gt: 0 } },
    include: { category: true },
    take: 10,
    skip: 0,
    orderBy: { createdAt: "desc" },
  });
  const newArrivals = await prisma.product.findMany({
    where: { isAvailable: true, stock: { gt: 0 } },
    include: { category: true },
    take: 10,
    skip: 10,
    orderBy: { createdAt: "desc" },
  });
  const shop = await getShopConfig();

  return (
    <>
      <TopBanner />
      <main className="px-4 md:px-8 lg:px-12 py-6">
      <section className="bg-gradient-to-r from-emerald-100 via-green-50 to-yellow-50 rounded-2xl p-6 md:p-10 mb-6 border-l-4 border-yellow-400 relative overflow-hidden">
        <div className="grid md:grid-cols-2 gap-6 items-center">
          <div className="relative z-10">
            <h1 className="text-3xl md:text-4xl font-bold text-emerald-800 mb-3">
              Online Grocery Sri Lanka<br />
              <span className="text-yellow-600">#1 Grocery Store</span> &amp; Delivery
            </h1>
            <p className="text-gray-800 mb-4">
              Shop 100+ grocery items at the best prices in Sri Lanka. Fast home delivery on fresh produce &amp; essentials. Trusted delivery from Nawalapitiya.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link href="/shop" className="inline-block bg-emerald-600 hover:bg-emerald-700 text-white px-6 py-2.5 rounded-lg font-medium">
                Shop Now
              </Link>
              <Link href="/register" className="inline-block bg-white border-2 border-emerald-600 text-emerald-700 hover:bg-emerald-50 px-6 py-2.5 rounded-lg font-medium">
                Create Account
              </Link>
            </div>
          </div>
          <div className="hidden md:block relative rounded-2xl overflow-hidden aspect-[4/3]">
            <Image
              src="https://images.unsplash.com/photo-1542838132-92c53300491e?w=800"
              alt="Fresh groceries"
              fill
              priority
              className="object-cover"
              sizes="500px"
            />
          </div>
        </div>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        <div className="bg-gradient-to-br from-emerald-600 to-green-500 text-white p-5 rounded-xl">
          <h3 className="font-bold text-lg">Free Delivery</h3>
          <p className="text-sm opacity-90">On orders above {formatRs(shop.freeDeliveryAbove)}</p>
        </div>
        <Link
          href="/login?next=/customer/ai-assistant"
          className="bg-gradient-to-br from-purple-600 to-pink-500 text-white p-5 rounded-xl hover:opacity-90 transition"
        >
          <h3 className="font-bold text-lg">AI Budget Assistant</h3>
          <p className="text-sm opacity-90">Smart suggestions (sign in to use)</p>
        </Link>
        <Link href="/sale" className="bg-gradient-to-br from-orange-500 to-red-500 text-white p-5 rounded-xl hover:opacity-90 transition">
          <h3 className="font-bold text-lg">On Sale</h3>
          <p className="text-sm opacity-90">Limited time offers - shop now</p>
        </Link>
      </section>

      <section className="mb-8">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-2xl font-bold text-gray-900 border-l-4 border-emerald-600 pl-3">Shop by Category</h2>
          <Link href="/shop" className="text-sm text-emerald-700 hover:underline font-medium">View all &rarr;</Link>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 xl:grid-cols-6 2xl:grid-cols-8 gap-4">
          {categories.map((cat) => (
            <Link key={cat.id} href={`/shop?category=${cat.slug}`}
              className="bg-white rounded-xl shadow-sm border hover:shadow-lg hover:border-emerald-400 transition text-center group overflow-hidden">
              <div className="aspect-square relative bg-gray-50 overflow-hidden">
                {cat.imageUrl && (
                  <Image src={cat.imageUrl} alt={cat.name} fill className="object-cover group-hover:scale-110 transition-transform duration-300" sizes="180px" />
                )}
              </div>
              <div className="p-3">
                <h4 className="font-semibold text-sm text-gray-900">{cat.name}</h4>
                <p className="text-xs text-gray-600">{cat._count.products} items</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section className="mb-8">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-2xl font-bold text-gray-900 border-l-4 border-yellow-400 pl-3">Top Choices</h2>
          <Link href="/shop" className="text-sm text-emerald-700 hover:underline font-medium">See all &rarr;</Link>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-6 2xl:grid-cols-8 gap-3">
          {topProducts.map((p) => (
            <Link key={p.id} href={`/shop/${p.id}`}
              className="bg-white rounded-xl shadow-sm border hover:shadow-lg transition overflow-hidden group">
              <div className="aspect-square relative bg-gray-50 overflow-hidden">
                <span className="absolute top-2 left-2 z-10 bg-yellow-400 text-emerald-900 text-xs font-bold px-2 py-0.5 rounded">Top Choice</span>
                {p.imageUrl && <Image src={p.imageUrl} alt={p.name} fill className="object-cover group-hover:scale-110 transition-transform duration-300" sizes="200px" />}
              </div>
              <div className="p-3">
                <p className="text-xs text-gray-600 uppercase tracking-wide">{p.category.name}</p>
                <h3 className="font-semibold text-sm mb-1 line-clamp-2 mt-1 text-gray-900 group-hover:text-emerald-700">{p.name}</h3>
                <p className="text-emerald-700 font-bold text-lg">{formatRs(p.price)}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {newArrivals.length > 0 && (
        <section className="mb-8">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-2xl font-bold text-gray-900 border-l-4 border-emerald-600 pl-3">New Arrivals</h2>
            <Link href="/shop" className="text-sm text-emerald-700 hover:underline font-medium">See all &rarr;</Link>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-6 2xl:grid-cols-8 gap-3">
            {newArrivals.map((p) => (
              <Link key={p.id} href={`/shop/${p.id}`}
                className="bg-white rounded-xl shadow-sm border hover:shadow-lg transition overflow-hidden group">
                <div className="aspect-square relative bg-gray-50 overflow-hidden">
                  <span className="absolute top-2 left-2 z-10 bg-emerald-600 text-white text-xs font-bold px-2 py-0.5 rounded">New</span>
                  {p.imageUrl && <Image src={p.imageUrl} alt={p.name} fill className="object-cover group-hover:scale-110 transition-transform duration-300" sizes="200px" />}
                </div>
                <div className="p-3">
                  <p className="text-xs text-gray-600 uppercase tracking-wide">{p.category.name}</p>
                  <h3 className="font-semibold text-sm mb-1 line-clamp-2 mt-1 text-gray-900 group-hover:text-emerald-700">{p.name}</h3>
                  <p className="text-emerald-700 font-bold text-lg">{formatRs(p.price)}</p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
      </main>
    </>
  );
}