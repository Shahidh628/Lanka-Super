import Link from "next/link";
import { auth, signOut } from "@/auth";
import Logo from "@/components/Logo";

export default async function DeliveryLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  return (
    <div className="min-h-screen bg-slate-50">
      <nav className="bg-gradient-to-r from-blue-700 to-blue-800 text-white shadow-md sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-5 py-3 flex justify-between items-center gap-4">
          <div className="flex items-center gap-5">
            <Link href="/delivery" className="flex items-center gap-2.5">
              <Logo variant="icon" size={34} />
              <div>
                <p className="font-bold leading-tight text-sm">Lanka Super</p>
                <p className="text-[11px] text-blue-200 font-medium leading-tight tracking-wide uppercase">Delivery Partner</p>
              </div>
            </Link>
            <div className="hidden sm:flex items-center gap-1">
              <Link href="/delivery" className="text-sm font-medium px-3 py-1.5 rounded-lg hover:bg-blue-600/60 transition">My Orders</Link>
              <Link href="/delivery/scan" className="text-sm font-medium px-3 py-1.5 rounded-lg hover:bg-blue-600/60 transition">Scan</Link>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-sm text-blue-100 hidden sm:inline truncate max-w-[140px]">{session?.user.name}</span>
            <form action={async () => { "use server"; await signOut({ redirectTo: "/login" }); }}>
              <button className="text-xs font-medium border border-blue-400/50 hover:bg-blue-600/60 px-3 py-1.5 rounded-lg transition">Sign out</button>
            </form>
          </div>
        </div>
        <div className="sm:hidden flex gap-1 px-5 pb-2.5">
          <Link href="/delivery" className="flex-1 text-center text-sm font-medium py-1.5 rounded-lg bg-blue-600/50">My Orders</Link>
          <Link href="/delivery/scan" className="flex-1 text-center text-sm font-medium py-1.5 rounded-lg bg-blue-600/50">Scan</Link>
        </div>
      </nav>
      {children}
    </div>
  );
}