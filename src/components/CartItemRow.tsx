"use client";
import Image from "next/image";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useCart } from "./CartContext";
import { pricePerSubUnit, lineTotal, formatQuantity, subUnitLabel } from "@/utils/unit";
import { formatRs } from "@/utils/format";
import QuantityUnitInput from "./QuantityUnitInput";

type Item = {
  id: string;
  quantity: number;
  product: { id: string; name: string; price: number; unit: string; sellByWeight: boolean; minQuantity: number | null; imageUrl: string | null };
};

export default function CartItemRow({ item }: { item: Item }) {
  const router = useRouter();
  const { refresh } = useCart();
  const [qty, setQty] = useState(item.quantity);
  const [loading, setLoading] = useState(false);
  const isWeight = item.product.sellByWeight;
  const min = item.product.minQuantity ?? 1;

  async function update(newQty: number) {
    if (newQty < min) return;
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
        <p className="text-sm text-gray-500">
          {isWeight
            ? `${formatRs(pricePerSubUnit(item.product))} per ${subUnitLabel(item.product.unit)}`
            : `Rs. ${item.product.price.toFixed(2)} per ${item.product.unit}`}
        </p>
      </div>
      {isWeight ? (
        <QuantityUnitInput unit={item.product.unit} min={min} value={qty} onChange={update} disabled={loading} />
      ) : (
        <div className="flex items-center gap-2">
          <button onClick={() => update(qty - 1)} disabled={loading || qty <= 1} className="w-8 h-8 border rounded hover:bg-gray-50 disabled:opacity-50">-</button>
          <span className="text-center min-w-8 px-1">{qty}</span>
          <button onClick={() => update(qty + 1)} disabled={loading} className="w-8 h-8 border rounded hover:bg-gray-50 disabled:opacity-50">+</button>
        </div>
      )}
      <div className="text-right w-28">
        <p className="font-bold">{formatRs(lineTotal(item.product, qty))}</p>
        {isWeight && <p className="text-xs text-gray-400">{formatQuantity(item.product, qty)}</p>}
        <button onClick={remove} disabled={loading} className="text-xs text-red-600 hover:underline">Remove</button>
      </div>
    </div>
  );
}
