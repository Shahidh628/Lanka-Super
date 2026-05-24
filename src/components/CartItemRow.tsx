"use client";
import Image from "next/image";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useCart } from "./CartContext";

type Item = {
  id: string;
  quantity: number;
  product: { id: string; name: string; price: number; unit: string; imageUrl: string | null };
};

export default function CartItemRow({ item }: { item: Item }) {
  const router = useRouter();
  const { refresh } = useCart();
  const [qty, setQty] = useState(item.quantity);
  const [loading, setLoading] = useState(false);

  async function update(newQty: number) {
    if (newQty < 1) return;
    setLoading(true);
    setQty(newQty);
    await fetch(`/api/cart/items/${item.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ quantity: newQty }),
    });
    await refresh();
    setLoading(false);
    router.refresh();
  }

  async function remove() {
    setLoading(true);
    await fetch(`/api/cart/items/${item.id}`, { method: "DELETE" });
    await refresh();
    router.refresh();
  }

  return (
    <div className="bg-white p-4 rounded-xl shadow-sm border flex gap-4 items-center">
      <div className="w-20 h-20 relative bg-gray-100 rounded-lg overflow-hidden shrink-0">
        {item.product.imageUrl && <Image src={item.product.imageUrl} alt={item.product.name} fill className="object-cover" sizes="80px" />}
      </div>
      <div className="flex-1 min-w-0">
        <h4 className="font-semibold">{item.product.name}</h4>
        <p className="text-sm text-gray-500">Rs. {item.product.price.toFixed(2)} per {item.product.unit}</p>
      </div>
      <div className="flex items-center gap-2">
        <button onClick={() => update(qty - 1)} disabled={loading || qty <= 1} className="w-8 h-8 border rounded hover:bg-gray-50 disabled:opacity-50">âˆ’</button>
        <span className="w-8 text-center">{qty}</span>
        <button onClick={() => update(qty + 1)} disabled={loading} className="w-8 h-8 border rounded hover:bg-gray-50 disabled:opacity-50">+</button>
      </div>
      <div className="text-right w-24">
        <p className="font-bold">Rs. {(item.product.price * qty).toFixed(2)}</p>
        <button onClick={remove} disabled={loading} className="text-xs text-red-600 hover:underline">Remove</button>
      </div>
    </div>
  );
}