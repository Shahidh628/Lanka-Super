import Link from "next/link";
import { auth, signOut } from "@/auth";

export default async function DeliveryLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-blue-700 text-white">
        <div className="max-w-6xl mx-auto px-6 py-3 flex justify-between items-center">
          <div className="flex items-center gap-6">
            <Link href="/delivery" className="text-xl font-bold">Delivery Partner</Link>
            <Link href="/delivery" className="text-sm hover:text-blue-100">My Orders</Link>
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