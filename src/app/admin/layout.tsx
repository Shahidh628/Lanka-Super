import Link from "next/link";
import { auth, signOut } from "@/auth";
import Logo from "@/components/Logo";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-emerald-700 text-white">
        <div className="max-w-7xl mx-auto px-6 py-3 flex justify-between items-center">
          <div className="flex items-center gap-5">
            <Link href="/admin" className="flex items-center gap-2">
              <Logo variant="icon" size={36} />
              <div>
                <p className="font-bold leading-tight">Lanka Super</p>
                <p className="text-xs text-emerald-100 leading-tight">Admin Panel</p>
              </div>
            </Link>
            <Link href="/admin" className="text-sm hover:text-yellow-300">Dashboard</Link>
            <Link href="/admin/products" className="text-sm hover:text-yellow-300">Products</Link>
            <Link href="/admin/categories" className="text-sm hover:text-yellow-300">Categories</Link>
            <Link href="/admin/orders" className="text-sm hover:text-yellow-300">Orders</Link>
            <Link href="/admin/scan" className="text-sm hover:text-yellow-300">Scan</Link>
            <Link href="/admin/partners" className="text-sm hover:text-yellow-300">Partners</Link>
            <Link href="/admin/complaints" className="text-sm hover:text-yellow-300">Complaints</Link>
            <Link href="/admin/settings" className="text-sm hover:text-yellow-300">Settings</Link>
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