"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import toast from "react-hot-toast";

type Category = { id: string; name: string; slug: string; imageUrl: string | null };

export default function CategoryActions({ category, hasProducts }: { category: Category; hasProducts: boolean }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({
    name: category.name,
    slug: category.slug,
    imageUrl: category.imageUrl ?? "",
  });

  async function handleDelete() {
    if (hasProducts) {
      toast.error("Cannot delete: category has products");
      return;
    }
    if (!confirm("Delete this category?")) return;
    setLoading(true);
    const res = await fetch(`/api/admin/categories/${category.id}`, { method: "DELETE" });
    setLoading(false);
    if (res.ok) {
      toast.success("Category deleted");
      router.refresh();
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    const res = await fetch(`/api/admin/categories/${category.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    setLoading(false);
    if (res.ok) {
      toast.success("Category updated");
      setEditing(false);
      router.refresh();
    } else {
      const d = await res.json();
      toast.error(d.error || "Failed to update");
    }
  }

  return (
    <>
      <div className="flex items-center gap-3">
        <button onClick={() => setEditing(true)} disabled={loading}
          className="text-emerald-700 hover:underline text-sm disabled:opacity-50">
          Edit
        </button>
        <button onClick={handleDelete} disabled={loading}
          className="text-red-600 hover:underline text-sm disabled:opacity-50">
          {loading ? "..." : "Delete"}
        </button>
      </div>

      {editing && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl border w-full max-w-md p-6">
            <h3 className="font-bold text-lg mb-4 text-gray-900">Edit Category</h3>
            <form onSubmit={handleSave} className="space-y-3">
              <div>
                <label className="block text-xs font-medium mb-1 text-gray-700">Name</label>
                <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg text-sm" />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1 text-gray-700">Slug</label>
                <input required value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg text-sm font-mono" />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1 text-gray-700">Image URL</label>
                <input type="url" value={form.imageUrl} onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
                  placeholder="https://..."
                  className="w-full px-3 py-2 border rounded-lg text-sm" />
              </div>
              <div className="flex gap-2 pt-2">
                <button type="button" onClick={() => setEditing(false)}
                  className="flex-1 px-3 py-2 border rounded-lg text-sm">
                  Cancel
                </button>
                <button type="submit" disabled={loading}
                  className="flex-1 px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-sm font-medium disabled:opacity-50">
                  {loading ? "Saving..." : "Save"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
