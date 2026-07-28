"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { useCart } from "./CartContext";

export default function WishlistItemActions({ wishlistId, productId, stock }: { wishlistId: string; productId: string; stock: number }) {
  const router = useRouter();
  const { refresh } = useCart();
  const [loading, setLoading] = useState(false);

  async function moveToCart() {
    setLoading(true);
    const res = await fetch("/api/cart/items", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ productId, quantity: 1 }),
    });
    if (res.ok) {
      // Remove from wishlist after adding to cart
      await fetch(`/api/wishlist/${wishlistId}`, { method: "DELETE" });
      await refresh();
      toast.success("Moved to cart");
      router.refresh();
    } else {
      toast.error("Could not add to cart");
    }
    setLoading(false);
  }

  async function remove() {
    setLoading(true);
    await fetch(`/api/wishlist/${wishlistId}`, { method: "DELETE" });
    toast.success("Removed from wishlist");
    router.refresh();
    setLoading(false);
  }

  return (
    <div className="px-3 pb-3 grid grid-cols-2 gap-2">
      <button onClick={moveToCart} disabled={loading || stock === 0}
        className="text-xs bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white py-2 rounded-lg font-medium">
        {stock === 0 ? "Sold out" : "Move to cart"}
      </button>
      <button onClick={remove} disabled={loading}
        className="text-xs border border-gray-300 hover:bg-gray-50 disabled:opacity-50 py-2 rounded-lg">
        Remove
      </button>
    </div>
  );
}