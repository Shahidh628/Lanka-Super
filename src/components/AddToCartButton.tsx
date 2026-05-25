"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { useCart } from "./CartContext";

export default function AddToCartButton({ productId, disabled }: { productId: string; disabled?: boolean }) {
  const router = useRouter();
  const { refresh } = useCart();
  const [loading, setLoading] = useState(false);

  async function handleAdd() {
    setLoading(true);
    const res = await fetch("/api/cart/items", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ productId, quantity: 1 }),
    });
    setLoading(false);
    if (res.ok) {
      toast.success("Added to cart");
      await refresh();
    } else {
      toast.error("Could not add to cart");
    }
  }

  return (
    <div className="flex gap-3">
      <button onClick={handleAdd} disabled={disabled || loading}
        className="flex-1 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white py-3 rounded-lg font-medium transition">
        {loading ? "Adding..." : "Add to Cart"}
      </button>
      <button onClick={() => router.push("/customer/cart")}
        className="px-6 py-3 border border-emerald-600 text-emerald-700 rounded-lg font-medium hover:bg-emerald-50 transition">
        View Cart
      </button>
    </div>
  );
}