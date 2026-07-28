"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import toast from "react-hot-toast";

export default function CategoryActions({ id, hasProducts }: { id: string; hasProducts: boolean }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handleDelete() {
    if (hasProducts) {
      toast.error("Cannot delete: category has products");
      return;
    }
    if (!confirm("Delete this category?")) return;
    setLoading(true);
    const res = await fetch(`/api/admin/categories/${id}`, { method: "DELETE" });
    setLoading(false);
    if (res.ok) {
      toast.success("Category deleted");
      router.refresh();
    }
  }

  return (
    <button onClick={handleDelete} disabled={loading}
      className="text-red-600 hover:underline text-sm disabled:opacity-50">
      {loading ? "..." : "Delete"}
    </button>
  );
}