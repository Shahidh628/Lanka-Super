"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { isWeightVolumeUnit, subUnitLabel } from "@/utils/unit";

type Category = { id: string; name: string };
type Product = {
  id: string; name: string; description: string | null;
  price: number; unit: string; stock: number;
  sellByWeight?: boolean; minQuantity?: number | null;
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
    sellByWeight: product?.sellByWeight ?? false,
    minQuantity: product?.minQuantity?.toString() ?? "",
    imageUrl: product?.imageUrl ?? "",
    categoryId: product?.categoryId ?? categories[0]?.id ?? "",
    isAvailable: product?.isAvailable ?? true,
    salePrice: product?.salePrice?.toString() ?? "",
    saleEndsAt: product?.saleEndsAt ? new Date(product.saleEndsAt).toISOString().slice(0, 16) : "",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const unitIsDivisible = isWeightVolumeUnit(form.unit);
  const subLabel = subUnitLabel(form.unit);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    const price = parseFloat(form.price);
    const stock = parseInt(form.stock);
    const salePrice = form.salePrice ? parseFloat(form.salePrice) : null;
    const sellByWeight = unitIsDivisible && form.sellByWeight;
    // Minimum order amount is optional — leaving it blank means customers can order any amount,
    // right down to the smallest measurable unit (1g/1ml).
    const minQuantity = sellByWeight && form.minQuantity.trim() ? parseInt(form.minQuantity) : null;

    if (price < 0) { setError("Price cannot be negative"); return; }
    if (stock < 0) { setError("Stock cannot be negative"); return; }
    if (salePrice !== null && salePrice < 0) { setError("Sale price cannot be negative"); return; }
    if (salePrice !== null && salePrice >= price) { setError("Sale price must be less than regular price"); return; }
    if (sellByWeight && form.minQuantity.trim() && (!minQuantity || minQuantity < 1)) {
      setError(`Minimum order amount (in ${subLabel}) must be at least 1, or leave it blank for any amount`);
      return;
    }

    setLoading(true);
    const payload = {
      ...form,
      price,
      stock,
      sellByWeight,
      minQuantity,
      salePrice,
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
          <input required type="number" step="0.01" min="0" value={form.price} onChange={e => setForm({...form, price: e.target.value})}
            className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none" />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1 text-gray-700">Unit</label>
          <input required value={form.unit} onChange={e => setForm({...form, unit: e.target.value})} placeholder="kg, each, pack"
            className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none" />
          <p className="text-xs text-gray-400 mt-1">Price above is per 1 {form.unit || "unit"}. Use kg, g, L or ml to allow smaller amounts.</p>
        </div>
        <div>
          <label className="block text-sm font-medium mb-1 text-gray-700">Stock</label>
          <input required type="number" min="0" step="1" value={form.stock} onChange={e => setForm({...form, stock: e.target.value})}
            className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none" />
        </div>
      </div>

      {unitIsDivisible && (
        <div className="border-2 border-emerald-200 bg-emerald-50 p-4 rounded-lg">
          <label className="flex items-center gap-2 mb-2">
            <input type="checkbox" checked={form.sellByWeight} onChange={e => setForm({...form, sellByWeight: e.target.checked})} />
            <span className="text-sm font-medium text-emerald-900">Let customers buy smaller amounts (e.g. 100{subLabel} instead of a whole {form.unit})</span>
          </label>
          {form.sellByWeight && (
            <div className="mt-2">
              <label className="block text-xs font-medium mb-1 text-emerald-900">Minimum order amount ({subLabel}) — optional</label>
              <input type="number" min="1" step="1" placeholder="Leave blank for any amount" value={form.minQuantity} onChange={e => setForm({...form, minQuantity: e.target.value})}
                className="w-full sm:w-48 px-3 py-2 border border-emerald-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none" />
              <p className="text-xs text-emerald-700 mt-1">
                {form.minQuantity.trim()
                  ? `Customers can type any amount, starting from ${form.minQuantity}${subLabel}.`
                  : `No minimum set — customers can order any amount, even just 1${subLabel}.`}
              </p>
            </div>
          )}
        </div>
      )}

      <div className="border-2 border-orange-200 bg-orange-50 p-4 rounded-lg">
        <h4 className="font-bold text-orange-800 mb-2">Sale / Promotion (optional)</h4>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium mb-1 text-orange-900">Sale Price (Rs.)</label>
            <input type="number" step="0.01" min="0" value={form.salePrice} onChange={e => setForm({...form, salePrice: e.target.value})}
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