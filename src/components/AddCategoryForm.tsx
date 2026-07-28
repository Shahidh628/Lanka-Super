"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";

export default function AddCategoryForm() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: "", slug: "", imageUrl: "" });
  const [loading, setLoading] = useState(false);

  function autoSlug(name: string) {
    return name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    const res = await fetch("/api/admin/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...form, slug: form.slug || autoSlug(form.name) }),
    });
    setLoading(false);
    if (res.ok) {
      toast.success("Category added");
      setForm({ name: "", slug: "", imageUrl: "" });
      setOpen(false);
      router.refresh();
    } else {
      const d = await res.json();
      toast.error(d.error || "Failed");
    }
  }

  if (!open) {
    return (
      <button onClick={() => setOpen(true)}
        className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-medium">
        + Add Category
      </button>
    );
  }

  return (
    <form onSubmit={submit} className="bg-white border rounded-xl p-5 grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
      <div>
        <label className="block text-xs font-medium mb-1 text-gray-700">Name</label>
        <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value, slug: autoSlug(e.target.value) })}
          placeholder="e.g. Frozen Foods"
          className="w-full px-3 py-2 border rounded-lg text-sm" />
      </div>
      <div>
        <label className="block text-xs font-medium mb-1 text-gray-700">Slug</label>
        <input value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })}
          placeholder="auto-generated"
          className="w-full px-3 py-2 border rounded-lg text-sm font-mono" />
      </div>
      <div>
        <label className="block text-xs font-medium mb-1 text-gray-700">Image URL</label>
        <input type="url" value={form.imageUrl} onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
          placeholder="https://..."
          className="w-full px-3 py-2 border rounded-lg text-sm" />
      </div>
      <div className="flex gap-2">
        <button type="button" onClick={() => setOpen(false)} className="px-3 py-2 border rounded-lg text-sm">Cancel</button>
        <button type="submit" disabled={loading}
          className="flex-1 px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-sm font-medium">
          {loading ? "..." : "Add"}
        </button>
      </div>
    </form>
  );
}