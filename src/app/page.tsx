import Link from "next/link";
import { auth } from "@/auth";
import { redirect } from "next/navigation";
export default async function HomePage() {
  const session = await auth();
  if (session) {
    const role = session.user.role;
    if (role === "ADMIN") redirect("/admin");
    if (role === "DELIVERY_PARTNER") redirect("/delivery");
    redirect("/customer");
  }
  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-emerald-100">
      <nav className="px-6 py-4 flex justify-between items-center">
        <h1 className="text-2xl font-bold text-emerald-700">Smart Grocery</h1>
        <div className="space-x-3">
          <Link href="/login" className="px-4 py-2 text-emerald-700 font-medium hover:underline">Sign in</Link>
          <Link href="/register" className="px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700">Get started</Link>
        </div>
      </nav>
      <main className="max-w-4xl mx-auto px-6 py-20 text-center">
        <h2 className="text-5xl font-bold text-gray-900 mb-6">Groceries delivered, <span className="text-emerald-600">intelligently</span></h2>
        <p className="text-xl text-gray-600 mb-10">Shop fresh groceries online, track your delivery live, and get AI-powered suggestions that fit your budget.</p>
        <Link href="/register" className="inline-block px-8 py-3 bg-emerald-600 text-white text-lg font-medium rounded-lg hover:bg-emerald-700">Start shopping</Link>
      </main>
    </div>
  );
}
