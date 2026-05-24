"use client";
import Link from "next/link";
import { useCart } from "./CartContext";
import { signOut } from "next-auth/react";

export default function CustomerNav({ userName }: { userName: string }) {
  const { count } = useCart();
  return (
    <nav className="bg-white border-b sticky top-0 z-10">
      <div className="max-w-6xl mx-auto px-6 py-3 flex justify-between items-center">
        <Link href="/customer" className="text-xl font-bold text-emerald-700">
          Smart Grocery
        </Link>
        <div className="flex items-center gap-6">
          <Link href="/customer/products" className="text-gray-700 hover:text-emerald-700">Browse</Link>
          <Link href="/customer/ai-assistant" className="text-purple-700 hover:text-purple-900 font-medium">
            ðŸ¤– AI Assistant
          </Link>
          <Link href="/customer/orders" className="text-gray-700 hover:text-emerald-700">My Orders</Link>
          <Link href="/customer/cart" className="relative text-gray-700 hover:text-emerald-700">
            Cart
            {count > 0 && (
              <span className="absolute -top-2 -right-3 bg-emerald-600 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">{count}</span>
            )}
          </Link>
          <span className="text-sm text-gray-500">Hi, {userName}</span>
          <button onClick={() => signOut({ callbackUrl: "/login" })} className="text-sm text-red-600 hover:underline">
            Sign out
          </button>
        </div>
      </div>
    </nav>
  );
}