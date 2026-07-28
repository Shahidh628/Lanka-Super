"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { getGuestCart, updateGuestCartQty, removeFromGuestCart, GuestCartItem } from "@/utils/guestCart";
import { formatRs } from "@/utils/format";
import { pricePerSubUnit, lineTotal, formatQuantity, subUnitLabel } from "@/utils/unit";
import QuantityUnitInput from "./QuantityUnitInput";

export default function GuestCartClient() {
  const [items, setItems] = useState<GuestCartItem[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setItems(getGuestCart());
    setLoaded(true);
    function onChange() {
      setItems(getGuestCart());
    }
    window.addEventListener("guest-cart-changed", onChange);
    window.addEventListener("storage", onChange);
    return () => {
      window.removeEventListener("guest-cart-changed", onChange);
      window.removeEventListener("storage", onChange);
    };
  }, []);

  const subtotal = items.reduce((s, i) => s + lineTotal(i, i.quantity), 0);

  if (!loaded) return null;

  return (
    <main className="max-w-4xl mx-auto px-6 py-8">
      <h1 className="text-3xl font-bold mb-6">Your Cart</h1>

      {items.length === 0 ? (
        <div className="bg-white p-12 rounded-2xl shadow-sm border text-center">
          <p className="text-gray-500 mb-4">Your cart is empty</p>
          <Link href="/shop" className="inline-block px-6 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700">
            Browse products
          </Link>
        </div>
      ) : (
        <div className="grid md:grid-cols-3 gap-6">
          <div className="md:col-span-2 space-y-3">
            {items.map((item) => {
              const isWeight = item.sellByWeight;
              const min = item.minQuantity ?? 1;
              return (
                <div key={item.productId} className="bg-white p-4 rounded-xl shadow-sm border flex gap-4 items-center">
                  <div className="w-16 h-16 relative rounded-lg overflow-hidden bg-gray-50 shrink-0">
                    {item.imageUrl && <Image src={item.imageUrl} alt={item.name} fill className="object-cover" sizes="64px" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium truncate">{item.name}</p>
                    <p className="text-sm text-gray-500">
                      {isWeight
                        ? `${formatRs(pricePerSubUnit(item))} per ${subUnitLabel(item.unit)}`
                        : `${formatRs(item.price)} / ${item.unit}`}
                    </p>
                  </div>
                  {isWeight ? (
                    <QuantityUnitInput
                      unit={item.unit}
                      min={min}
                      value={item.quantity}
                      onChange={(n) => { if (n >= min) updateGuestCartQty(item.productId, n); }}
                    />
                  ) : (
                    <div className="flex items-center gap-2">
                      <button onClick={() => updateGuestCartQty(item.productId, item.quantity - 1)}
                        className="w-8 h-8 border rounded-lg font-bold hover:bg-gray-50">&minus;</button>
                      <span className="text-center min-w-8 px-1">{item.quantity}</span>
                      <button onClick={() => updateGuestCartQty(item.productId, item.quantity + 1)}
                        className="w-8 h-8 border rounded-lg font-bold hover:bg-gray-50">+</button>
                    </div>
                  )}
                  <div className="text-right w-24 shrink-0">
                    <p className="font-bold text-emerald-700">{formatRs(lineTotal(item, item.quantity))}</p>
                    {isWeight && <p className="text-xs text-gray-400">{formatQuantity(item, item.quantity)}</p>}
                  </div>
                  <button onClick={() => removeFromGuestCart(item.productId)}
                    className="text-red-600 hover:underline text-sm shrink-0">Remove</button>
                </div>
              );
            })}
          </div>

          <div className="bg-white p-6 rounded-2xl shadow-sm border h-fit">
            <h3 className="font-bold text-lg mb-4">Order Summary</h3>
            <div className="space-y-2 mb-4">
              <div className="flex justify-between text-sm">
                <span>Subtotal</span><span>{formatRs(subtotal)}</span>
              </div>
              <p className="text-xs text-gray-400 italic">Delivery fee is calculated at checkout based on your location.</p>
              <div className="border-t pt-2 flex justify-between font-bold">
                <span>Total</span><span>{formatRs(subtotal)}</span>
              </div>
            </div>
            <Link href="/login?next=/cart" className="block w-full text-center bg-emerald-600 hover:bg-emerald-700 text-white py-3 rounded-lg font-medium">
              Sign in to Checkout
            </Link>
            <p className="text-xs text-gray-500 text-center mt-3">
              New here?{" "}
              <Link href="/register?next=/cart" className="text-emerald-700 hover:underline font-medium">
                Create an account
              </Link>{" "}
              &mdash; your cart will be saved.
            </p>
          </div>
        </div>
      )}
    </main>
  );
}
