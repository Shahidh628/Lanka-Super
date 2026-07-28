"use client";
import { createContext, useContext, useEffect, useState, useCallback, ReactNode } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { getGuestCart, guestCartCount, clearGuestCart } from "@/utils/guestCart";

type CartContextType = {
  count: number;
  refresh: () => Promise<void>;
};

const CartContext = createContext<CartContextType>({ count: 0, refresh: async () => {} });

export function CartProvider({ children }: { children: ReactNode }) {
  const { status } = useSession();
  const router = useRouter();
  const [count, setCount] = useState(0);

  const refresh = useCallback(async () => {
    if (status === "authenticated") {
      try {
        const res = await fetch("/api/cart");
        if (res.ok) {
          const data = await res.json();
          const total = data.items?.reduce((s: number, i: { quantity: number }) => s + i.quantity, 0) ?? 0;
          setCount(total);
          return;
        }
      } catch {}
    }
    setCount(guestCartCount());
  }, [status]);

  // Whenever the user becomes authenticated, merge any guest cart (added while logged out) into their account cart.
  useEffect(() => {
    if (status !== "authenticated") {
      if (status === "unauthenticated") refresh();
      return;
    }
    const guestItems = getGuestCart();
    if (guestItems.length === 0) {
      refresh();
      return;
    }
    (async () => {
      await fetch("/api/cart/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items: guestItems.map((i) => ({ productId: i.productId, quantity: i.quantity })) }),
      });
      clearGuestCart();
      await refresh();
      router.refresh();
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status]);

  // Keep the badge count in sync with guest-cart edits made elsewhere on the page.
  useEffect(() => {
    function onGuestChange() {
      if (status !== "authenticated") refresh();
    }
    window.addEventListener("guest-cart-changed", onGuestChange);
    window.addEventListener("storage", onGuestChange);
    return () => {
      window.removeEventListener("guest-cart-changed", onGuestChange);
      window.removeEventListener("storage", onGuestChange);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status]);

  return <CartContext.Provider value={{ count, refresh }}>{children}</CartContext.Provider>;
}

export const useCart = () => useContext(CartContext);
