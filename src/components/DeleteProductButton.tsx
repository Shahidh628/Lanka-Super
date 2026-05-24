"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";

export default function DeleteProductButton({ id }: { id: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handleDelete() {
    if (!confirm("Delete this product? This cannot be undone.")) return;
    setLoading(true);
    const res = await fetch(`/api/admin/products/${id}`, { method: "DELETE" });
    setLoading(false);
    if (res.ok) router.refresh();
    else alert("Failed to delete (product may have orders linked).");
  }

  return (
    <button onClick={handleDelete} disabled={loading} className="text-red-600 hover:underline text-sm disabled:opacity-50">
      {loading ? "..." : "Delete"}
    </button>
  );
}