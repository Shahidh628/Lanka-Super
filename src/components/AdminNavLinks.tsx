"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/admin", label: "Dashboard" },
  { href: "/admin/orders", label: "Orders" },
  { href: "/admin/products", label: "Products" },
  { href: "/admin/categories", label: "Categories" },
  { href: "/admin/scan", label: "Scan" },
  { href: "/admin/partners", label: "Delivery Partners" },
  { href: "/admin/complaints", label: "Complaints" },
  { href: "/admin/settings", label: "Settings" },
];

function isActive(pathname: string, href: string): boolean {
  return href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);
}

export function AdminSidebarLinks() {
  const pathname = usePathname();
  return (
    <nav className="flex-1 py-4 px-3 space-y-0.5 overflow-y-auto">
      {LINKS.map((l) => {
        const active = isActive(pathname, l.href);
        return (
          <Link
            key={l.href}
            href={l.href}
            className={`block px-3.5 py-2.5 rounded-lg text-sm font-medium border-l-4 transition ${
              active
                ? "bg-emerald-50 text-emerald-700 border-emerald-600"
                : "text-slate-600 border-transparent hover:bg-slate-50 hover:text-slate-900"
            }`}
          >
            {l.label}
          </Link>
        );
      })}
    </nav>
  );
}

export function AdminMobileLinks() {
  const pathname = usePathname();
  return (
    <div className="flex gap-1.5 px-3 py-2 overflow-x-auto">
      {LINKS.map((l) => {
        const active = isActive(pathname, l.href);
        return (
          <Link
            key={l.href}
            href={l.href}
            className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition ${
              active ? "bg-emerald-600 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            {l.label}
          </Link>
        );
      })}
    </div>
  );
}
