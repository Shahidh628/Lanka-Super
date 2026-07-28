"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import toast from "react-hot-toast";
import { useCart } from "./CartContext";
import { addToGuestCart } from "@/utils/guestCart";

type Props = {
  productId: string;
  disabled?: boolean;
  quantity?: number;
  product?: { name: string; price: number; unit: string; sellByWeight: boolean; minQuantity: number | null; imageUrl: string | null };
};

export default function AddToCartButton({ productId, disabled, quantity = 1, product }: Props) {
  const router = useRouter();
  const { status } = useSession();
  const { refresh } = useCart();
  const [loading, setLoading] = useState(false);

  async function handleAdd() {
    setLoading(true);
    if (status === "authenticated") {
      const res = await fetch("/api/cart/items", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId, quantity }),
      });
      setLoading(false);
      if (res.ok) {
        toast.success("Added to cart");
        await refresh();
      } else {
        toast.error("Could not add to cart");
      }
      return;
    }

    // Guest (not signed in) — keep the cart in the browser until they check out.
    if (!product) {
      setLoading(false);
      toast.error("Could not add to cart");
      return;
    }
    addToGuestCart({
      productId, name: product.name, price: product.price, unit: product.unit,
      sellByWeight: product.sellByWeight, minQuantity: product.minQuantity, imageUrl: product.imageUrl,
    }, quantity);
    setLoading(false);
    toast.success("Added to cart");
    await refresh();
  }

  return (
    <div className="flex gap-3">
      <button onClick={handleAdd} disabled={disabled || loading}
        className="flex-1 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white py-3 rounded-lg font-medium transition">
        {loading ? "Adding..." : "Add to Cart"}
      </button>
      <button onClick={() => router.push("/cart")}
        className="px-6 py-3 border border-emerald-600 text-emerald-700 rounded-lg font-medium hover:bg-emerald-50 transition">
        View Cart
      </button>
    </div>
  );
}
