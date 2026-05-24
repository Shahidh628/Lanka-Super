import Link from "next/link";
import { auth, signOut } from "@/auth";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-emerald-700 text-white">
        <div className="max-w-7xl mx-auto px-6 py-3 flex justify-between items-center">
          <div className="flex items-center gap-6">
            <Link href="/admin" className="text-xl font-bold">Admin Panel</Link>
            <Link href="/admin" className="text-sm hover:text-emerald-100">Dashboard</Link>
            <Link href="/admin/products" className="text-sm hover:text-emerald-100">Products</Link>
            <Link href="/admin/orders" className="text-sm hover:text-emerald-100">Orders</Link>
            <Link href="/admin/partners" className="text-sm hover:text-emerald-100">Delivery Partners</Link>
            <Link href="/admin/complaints" className="text-sm hover:text-emerald-100">Complaints</Link>
            <Link href="/admin/settings" className="text-sm hover:text-emerald-100">Settings</Link>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-sm">{session?.user.name}</span>
            <form action={async () => { "use server"; await signOut({ redirectTo: "/login" }); }}>
              <button className="text-sm hover:underline">Sign out</button>
            </form>
          </div>
        </div>
      </nav>
      {children}
    </div>
  );
}