"use client";
import { useState } from "react";
import toast from "react-hot-toast";

export default function WishlistHeart({ productId, initiallyInList }: { productId: string; initiallyInList?: boolean }) {
  const [inList, setInList] = useState(initiallyInList ?? false);
  const [loading, setLoading] = useState(false);

  async function toggle(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    if (loading) return;
    setLoading(true);
    const res = await fetch("/api/wishlist", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ productId }),
    });
    setLoading(false);
    if (res.ok) {
      const data = await res.json();
      if (data.removed) {
        setInList(false);
        toast.success("Removed from wishlist");
      } else {
        setInList(true);
        toast.success("Saved to wishlist");
      }
    }
  }

  return (
    <button onClick={toggle} disabled={loading}
      aria-label={inList ? "Remove from wishlist" : "Save to wishlist"}
      className="absolute top-2 right-2 z-10 w-9 h-9 bg-white/90 hover:bg-white rounded-full flex items-center justify-center shadow-md transition disabled:opacity-50">
      {inList ? (
        <svg className="w-5 h-5 text-red-500" fill="currentColor" viewBox="0 0 24 24">
          <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/>
        </svg>
      ) : (
        <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"/>
        </svg>
      )}
    </button>
  );
}