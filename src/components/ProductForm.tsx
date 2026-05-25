"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";

type Category = { id: string; name: string };
type Product = {
  id: string; name: string; description: string | null;
  price: number; unit: string; stock: number;
  imageUrl: string | null; isAvailable: boolean; categoryId: string;
  salePrice?: number | null; saleEndsAt?: Date | string | null;
};

export default function ProductForm({ categories, product }: { categories: Category[]; product?: Product }) {
  const router = useRouter();
  const [form, setForm] = useState({
    name: product?.name ?? "",
    description: product?.description ?? "",
    price: product?.price.toString() ?? "",
    unit: product?.unit ?? "each",
    stock: product?.stock.toString() ?? "0",
    imageUrl: product?.imageUrl ?? "",
    categoryId: product?.categoryId ?? categories[0]?.id ?? "",
    isAvailable: product?.isAvailable ?? true,
    salePrice: product?.salePrice?.toString() ?? "",
    saleEndsAt: product?.saleEndsAt ? new Date(product.saleEndsAt).toISOString().slice(0, 16) : "",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true); setError("");
    const payload = {
      ...form,
      price: parseFloat(form.price),
      stock: parseInt(form.stock),
      salePrice: form.salePrice ? parseFloat(form.salePrice) : null,
      saleEndsAt: form.saleEndsAt ? new Date(form.saleEndsAt).toISOString() : null,
    };
    const res = await fetch(
      product ? `/api/admin/products/${product.id}` : "/api/admin/products",
      {
        method: product ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      }
    );
    setLoading(false);
    if (!res.ok) { setError("Failed to save"); toast.error("Save failed"); return; }
    toast.success(product ? "Product updated" : "Product created");
    router.push("/admin/products");
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className="bg-white p-6 rounded-2xl shadow-sm border space-y-4">
      <div>
        <label className="block text-sm font-medium mb-1 text-gray-700">Name</label>
        <input required value={form.name} onChange={e => setForm({...form, name: e.target.value})}
          className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none" />
      </div>
      <div>
        <label className="block text-sm font-medium mb-1 text-gray-700">Description</label>
        <textarea value={form.description} onChange={e => setForm({...form, description: e.target.value})} rows={3}
          className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none" />
      </div>
      <div>
        <label className="block text-sm font-medium mb-1 text-gray-700">Category</label>
        <select required value={form.categoryId} onChange={e => setForm({...form, categoryId: e.target.value})}
          className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none">
          {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </div>
      <div className="grid grid-cols-3 gap-3">
        <div>
          <label className="block text-sm font-medium mb-1 text-gray-700">Price (Rs.)</label>
          <input required type="number" step="0.01" value={form.price} onChange={e => setForm({...form, price: e.target.value})}
            className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none" />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1 text-gray-700">Unit</label>
          <input required value={form.unit} onChange={e => setForm({...form, unit: e.target.value})} placeholder="kg, each, pack"
            className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none" />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1 text-gray-700">Stock</label>
          <input required type="number" value={form.stock} onChange={e => setForm({...form, stock: e.target.value})}
            className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none" />
        </div>
      </div>

      <div className="border-2 border-orange-200 bg-orange-50 p-4 rounded-lg">
        <h4 className="font-bold text-orange-800 mb-2">&#127991; Sale / Promotion (optional)</h4>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium mb-1 text-orange-900">Sale Price (Rs.)</label>
            <input type="number" step="0.01" value={form.salePrice} onChange={e => setForm({...form, salePrice: e.target.value})}
              placeholder="Leave empty for no sale"
              className="w-full px-3 py-2 border border-orange-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:outline-none" />
            <p className="text-xs text-orange-700 mt-1">Should be less than regular price</p>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1 text-orange-900">Sale Ends (optional)</label>
            <input type="datetime-local" value={form.saleEndsAt} onChange={e => setForm({...form, saleEndsAt: e.target.value})}
              className="w-full px-3 py-2 border border-orange-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:outline-none" />
            <p className="text-xs text-orange-700 mt-1">Leave empty for unlimited time</p>
          </div>
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium mb-1 text-gray-700">Image URL</label>
        <input type="url" value={form.imageUrl} onChange={e => setForm({...form, imageUrl: e.target.value})} placeholder="https://..."
          className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none" />
      </div>
      <label className="flex items-center gap-2">
        <input type="checkbox" checked={form.isAvailable} onChange={e => setForm({...form, isAvailable: e.target.checked})} />
        <span className="text-sm text-gray-700">Available for purchase</span>
      </label>

      {error && <p className="text-red-600 text-sm">{error}</p>}
      <button type="submit" disabled={loading}
        className="w-full bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white py-3 rounded-lg font-medium">
        {loading ? "Saving..." : product ? "Update Product" : "Add Product"}
      </button>
    </form>
  );
}