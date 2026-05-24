import Link from "next/link";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

export default async function CustomerDashboard() {
  const session = await auth();
  const categories = await prisma.category.findMany({
    include: { _count: { select: { products: true } } },
  });

  return (
    <main className="max-w-6xl mx-auto px-6 py-10">
      <div className="bg-gradient-to-r from-emerald-600 to-green-500 rounded-2xl p-8 text-white mb-6">
        <h2 className="text-3xl font-bold mb-2">Welcome, {session?.user.name}!</h2>
        <p className="text-emerald-50">Fresh groceries delivered to your door</p>
        <Link href="/customer/products" className="inline-block mt-4 px-6 py-2 bg-white text-emerald-700 rounded-lg font-medium hover:bg-emerald-50">
          Browse all products
        </Link>
      </div>

      <Link href="/customer/ai-assistant" className="block bg-gradient-to-r from-purple-600 to-pink-500 rounded-2xl p-6 text-white mb-8 hover:opacity-90 transition">
        <div className="flex justify-between items-center">
          <div>
            <h3 className="text-2xl font-bold mb-1">ðŸ¤– Try AI Budget Assistant</h3>
            <p className="text-purple-50">Get smart grocery suggestions that fit your budget</p>
          </div>
          <span className="text-3xl">â†’</span>
        </div>
      </Link>

      <h3 className="text-2xl font-bold mb-4">Shop by Category</h3>
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        {categories.map((cat) => (
          <Link key={cat.id} href={`/customer/products?category=${cat.slug}`}
            className="bg-white p-6 rounded-xl shadow-sm border hover:shadow-md transition flex items-center gap-4">
            <span className="text-4xl">{cat.icon}</span>
            <div>
              <h4 className="font-semibold text-lg">{cat.name}</h4>
              <p className="text-sm text-gray-500">{cat._count.products} items</p>
            </div>
          </Link>
        ))}
      </div>
    </main>
  );
}