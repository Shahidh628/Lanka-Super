"use client";
import Link from "next/link";
import Image from "next/image";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useSession, signOut } from "next-auth/react";
import Logo from "./Logo";
import { useCart } from "./CartContext";

type Category = { id: string; name: string; slug: string; imageUrl: string | null };

export default function PublicNav({ categories }: { categories: Category[] }) {
  const router = useRouter();
  const { data: session, status } = useSession();
  const { count } = useCart();
  const [search, setSearch] = useState("");
  const [showCats, setShowCats] = useState(false);
  const [showProfile, setShowProfile] = useState(false);

  function doSearch(e: React.FormEvent) {
    e.preventDefault();
    if (search.trim()) {
      router.push(`/shop?q=${encodeURIComponent(search.trim())}`);
    }
  }

  return (
    <>
      <nav className="bg-emerald-700 text-white sticky top-0 z-30">
        <div className="px-4 md:px-8 lg:px-12 py-3 flex items-center gap-4">
          <Link href="/" className="shrink-0">
            <Logo variant="compact" size={40} onDark />
          </Link>

          <div className="relative hidden md:block">
            <button onClick={() => setShowCats(!showCats)}
              className="flex items-center gap-2 bg-emerald-800 hover:bg-emerald-900 px-4 py-2 rounded-lg text-sm font-medium text-white">
              All Categories
            </button>
            {showCats && (
              <>
                <div className="fixed inset-0 z-10" onClick={() => setShowCats(false)} />
                <div className="absolute top-full mt-2 left-0 w-72 bg-white text-gray-900 rounded-lg shadow-xl border z-20 py-2 max-h-[70vh] overflow-y-auto">
                  <Link href="/shop" onClick={() => setShowCats(false)}
                    className="block px-4 py-2 hover:bg-emerald-50 hover:text-emerald-700 text-sm font-medium text-gray-900">
                    All Products
                  </Link>
                  <div className="border-t my-1" />
                  {categories.map((cat) => (
                    <Link key={cat.id} href={`/shop?category=${cat.slug}`} onClick={() => setShowCats(false)}
                      className="flex items-center gap-3 px-4 py-2 hover:bg-emerald-50 hover:text-emerald-700 text-sm text-gray-900">
                      <span className="w-7 h-7 rounded-full overflow-hidden bg-gray-100 shrink-0 relative">
                        {cat.imageUrl && <Image src={cat.imageUrl} alt="" fill className="object-cover" sizes="28px" />}
                      </span>
                      {cat.name}
                    </Link>
                  ))}
                </div>
              </>
            )}
          </div>

          <form onSubmit={doSearch} className="flex-1 flex max-w-2xl">
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="SEARCH PRODUCTS..."
              className="flex-1 px-4 py-2 rounded-l-lg text-gray-900 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-yellow-400"
            />
            <button type="submit" className="bg-yellow-400 hover:bg-yellow-500 text-emerald-900 px-5 rounded-r-lg font-bold text-sm">
              Search
            </button>
          </form>

          <div className="flex items-center gap-3 ml-auto shrink-0">
            <Link href={status === "authenticated" ? "/customer/cart" : "/cart"} className="relative p-2 hover:bg-emerald-800 rounded-lg text-white" aria-label="Cart">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z"/>
              </svg>
              {count > 0 && (
                <span className="absolute -top-1 -right-1 bg-yellow-400 text-emerald-900 text-xs rounded-full w-5 h-5 flex items-center justify-center font-bold">
                  {count}
                </span>
              )}
            </Link>

            {status === "authenticated" ? (
              <>
                <Link href="/customer/wishlist" className="p-2 hover:bg-emerald-800 rounded-lg hidden md:block text-white" aria-label="Wishlist">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"/>
                  </svg>
                </Link>
                <div className="relative">
                  <button onClick={() => setShowProfile(!showProfile)}
                    className="p-2 hover:bg-emerald-800 rounded-lg text-white" aria-label="Profile">
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"/>
                    </svg>
                  </button>
                  {showProfile && (
                    <>
                      <div className="fixed inset-0 z-10" onClick={() => setShowProfile(false)} />
                      <div className="absolute top-full right-0 mt-2 w-56 bg-white text-gray-900 rounded-lg shadow-xl border z-20 py-2">
                        <div className="px-4 py-2 border-b">
                          <p className="text-xs text-gray-500">Signed in as</p>
                          <p className="font-medium truncate text-gray-900">{session?.user?.name}</p>
                        </div>
                        <Link href="/customer" className="block px-4 py-2 hover:bg-gray-50 text-sm text-gray-900">Dashboard</Link>
                        <Link href="/customer/orders" className="block px-4 py-2 hover:bg-gray-50 text-sm text-gray-900">My Orders</Link>
                        <Link href="/customer/wishlist" className="block px-4 py-2 hover:bg-gray-50 text-sm text-gray-900">Wishlist</Link>
                        <Link href="/customer/ai-assistant" className="block px-4 py-2 hover:bg-gray-50 text-sm text-gray-900">AI Assistant</Link>
                        <div className="border-t my-1" />
                        <button onClick={() => signOut({ callbackUrl: "/" })}
                          className="block w-full text-left px-4 py-2 hover:bg-red-50 text-sm text-red-600">
                          Sign out
                        </button>
                      </div>
                    </>
                  )}
                </div>
              </>
            ) : (
              <div className="flex gap-2">
                <Link href="/login" className="px-3 py-1.5 text-sm hover:bg-emerald-800 rounded-lg text-white">Sign in</Link>
                <Link href="/register" className="bg-yellow-400 text-emerald-900 px-3 py-1.5 rounded-lg text-sm font-bold hover:bg-yellow-500">Register</Link>
              </div>
            )}
          </div>
        </div>
      </nav>

      {/* Sub-navbar - DARK TEXT on white background */}
      <div className="bg-white border-b sticky top-[68px] z-20 hidden md:block shadow-sm">
        <div className="px-4 md:px-8 lg:px-12 py-2 flex items-center gap-2 text-sm overflow-x-auto">
          <Link href="/shop" className="px-3 py-2 hover:bg-emerald-50 rounded-lg whitespace-nowrap text-gray-800 font-medium">
            Top Choices
          </Link>
          <Link href="/shop?category=vegetables" className="px-3 py-2 hover:bg-emerald-50 rounded-lg whitespace-nowrap text-gray-800 font-medium">
            Fresh Today
          </Link>
          <Link href="/shop" className="px-3 py-2 hover:bg-emerald-50 rounded-lg whitespace-nowrap text-gray-800 font-medium">
            Rush Delivery
          </Link>
          <Link href="/sale" className="px-3 py-2 hover:bg-orange-50 rounded-lg whitespace-nowrap text-orange-700 font-semibold">
            On Sale
          </Link>
          {status === "authenticated" && (
            <Link href="/customer/ai-assistant" className="px-3 py-2 hover:bg-purple-50 rounded-lg whitespace-nowrap text-purple-700 font-semibold">
              AI Assistant
            </Link>
          )}
          {status === "authenticated" && (
            <Link href="/customer/orders" className="px-3 py-2 hover:bg-emerald-50 rounded-lg whitespace-nowrap text-gray-800 font-medium">
              My Orders
            </Link>
          )}
          <div className="flex-1" />
          <span className="text-xs text-gray-700 hidden lg:block">
            Order by phone: <strong className="text-emerald-700">+94 75 575 7747</strong>
          </span>
        </div>
      </div>
    </>
  );
}
