"use client";
import { createContext, useContext, useEffect, useState, ReactNode } from "react";

type CartContextType = {
  count: number;
  refresh: () => Promise<void>;
};

const CartContext = createContext<CartContextType>({ count: 0, refresh: async () => {} });

export function CartProvider({ children }: { children: ReactNode }) {
  const [count, setCount] = useState(0);

  const refresh = async () => {
    try {
      const res = await fetch("/api/cart");
      if (res.ok) {
        const data = await res.json();
        const total = data.items?.reduce((s: number, i: { quantity: number }) => s + i.quantity, 0) ?? 0;
        setCount(total);
      }
    } catch {}
  };

  useEffect(() => { refresh(); }, []);

  return <CartContext.Provider value={{ count, refresh }}>{children}</CartContext.Provider>;
}

export const useCart = () => useContext(CartContext);