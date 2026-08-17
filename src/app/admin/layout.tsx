import Link from "next/link";
import { auth, signOut } from "@/auth";
import Logo from "@/components/Logo";
import { AdminSidebarLinks, AdminMobileLinks } from "@/components/AdminNavLinks";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  const initial = (session?.user.name ?? "A").trim().charAt(0).toUpperCase();

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="md:flex">
        {/* Desktop sidebar */}
        <aside className="hidden md:flex md:w-64 md:flex-col md:fixed md:inset-y-0 bg-white border-r border-slate-200">
          <Link href="/admin" className="h-16 flex items-center gap-2.5 px-5 border-b border-slate-100 shrink-0">
            <Logo variant="icon" size={34} />
            <div className="min-w-0">
              <p className="font-bold text-slate-900 leading-tight text-sm truncate">Lanka Super</p>
              <p className="text-[11px] text-emerald-600 font-semibold leading-tight tracking-wider uppercase">Admin Panel</p>
            </div>
          </Link>

          <AdminSidebarLinks />

          <div className="p-4 border-t border-slate-100 shrink-0">
            <div className="flex items-center gap-2.5 mb-3">
              <span className="w-8 h-8 rounded-full bg-emerald-600 text-white text-sm font-bold flex items-center justify-center shrink-0">
                {initial}
              </span>
              <div className="min-w-0">
                <p className="text-xs text-slate-400 leading-tight">Signed in as</p>
                <p className="text-sm font-medium text-slate-800 truncate leading-tight">{session?.user.name}</p>
              </div>
            </div>
            <form action={async () => { "use server"; await signOut({ redirectTo: "/login" }); }}>
              <button className="w-full text-sm font-medium text-slate-600 hover:text-red-600 hover:bg-red-50 border border-slate-200 hover:border-red-200 rounded-lg py-2 transition">
                Sign out
              </button>
            </form>
          </div>
        </aside>

        {/* Mobile top bar */}
        <div className="md:hidden sticky top-0 z-30 bg-white border-b border-slate-200 shadow-sm">
          <div className="flex items-center justify-between px-4 py-3">
            <Link href="/admin" className="flex items-center gap-2">
              <Logo variant="icon" size={30} />
              <div>
                <p className="font-bold text-slate-900 leading-tight text-sm">Lanka Super</p>
                <p className="text-[10px] text-emerald-600 font-semibold leading-tight tracking-wider uppercase">Admin Panel</p>
              </div>
            </Link>
            <form action={async () => { "use server"; await signOut({ redirectTo: "/login" }); }}>
              <button className="text-xs font-medium text-slate-500 hover:text-red-600">Sign out</button>
            </form>
          </div>
          <AdminMobileLinks />
        </div>

        {/* Main content */}
        <main className="flex-1 min-w-0 md:pl-64">{children}</main>
      </div>
    </div>
  );
}
