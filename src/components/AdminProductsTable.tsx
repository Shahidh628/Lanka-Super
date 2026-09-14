"use client";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import DeleteProductButton from "@/components/DeleteProductButton";

export type AdminProductRow = {
  id: string;
  name: string;
  imageUrl: string | null;
  categoryName: string;
  price: number;
  salePrice: number | null;
  onSale: boolean;
  unit: string;
  sellByWeight: boolean;
  minQuantity: number | null;
  stock: number;
  isAvailable: boolean;
};

export default function AdminProductsTable({ products }: { products: AdminProductRow[] }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [bulkDeleting, setBulkDeleting] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) => p.name.toLowerCase().includes(q) || p.categoryName.toLowerCase().includes(q)
    );
  }, [products, query]);

  // Only the currently-filtered rows count for "select all" - selecting while a search is
  // active shouldn't silently also select products the admin can't currently see.
  const filteredIds = useMemo(() => filtered.map((p) => p.id), [filtered]);
  const allFilteredSelected = filteredIds.length > 0 && filteredIds.every((id) => selected.has(id));
  const someFilteredSelected = filteredIds.some((id) => selected.has(id));

  function toggleOne(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleAllFiltered() {
    setSelected((prev) => {
      const next = new Set(prev);
      if (allFilteredSelected) {
        for (const id of filteredIds) next.delete(id);
      } else {
        for (const id of filteredIds) next.add(id);
      }
      return next;
    });
  }

  async function handleBulkDelete() {
    const count = selected.size;
    if (count === 0) return;
    if (!confirm(`Delete ${count} selected product${count === 1 ? "" : "s"}? This cannot be undone. Products with existing orders will be hidden instead of deleted.`)) return;

    setBulkDeleting(true);
    try {
      const res = await fetch("/api/admin/products/bulk-delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids: Array.from(selected) }),
      });
      if (!res.ok) {
        alert("Failed to delete selected products.");
        return;
      }
      const data = await res.json();
      setSelected(new Set());
      router.refresh();
      if (data.hidden > 0) {
        alert(`${data.deleted} product${data.deleted === 1 ? "" : "s"} deleted. ${data.hidden} had existing orders and ${data.hidden === 1 ? "was" : "were"} hidden instead.`);
      }
    } finally {
      setBulkDeleting(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search products by name or category..."
            className="w-full sm:w-96 px-4 py-2 border rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none"
          />
          {query && (
            <p className="text-xs text-gray-500 mt-1">
              {filtered.length} of {products.length} products
            </p>
          )}
        </div>
        {selected.size > 0 && (
          <button
            onClick={handleBulkDelete}
            disabled={bulkDeleting}
            className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg font-medium text-sm disabled:opacity-50"
          >
            {bulkDeleting ? "Deleting..." : `Delete Selected (${selected.size})`}
          </button>
        )}
      </div>

      <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-50 border-b">
            <tr className="text-left text-sm text-gray-700">
              <th className="px-4 py-3 w-10">
                <input
                  type="checkbox"
                  checked={allFilteredSelected}
                  ref={(el) => {
                    if (el) el.indeterminate = someFilteredSelected && !allFilteredSelected;
                  }}
                  onChange={toggleAllFiltered}
                  aria-label="Select all products"
                  className="w-4 h-4"
                />
              </th>
              <th className="px-4 py-3">Image</th>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3">Price</th>
              <th className="px-4 py-3">Stock</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((p) => (
              <tr key={p.id} className={`border-b text-sm text-gray-900 ${selected.has(p.id) ? "bg-emerald-50" : ""}`}>
                <td className="px-4 py-3">
                  <input
                    type="checkbox"
                    checked={selected.has(p.id)}
                    onChange={() => toggleOne(p.id)}
                    aria-label={`Select ${p.name}`}
                    className="w-4 h-4"
                  />
                </td>
                <td className="px-4 py-3">
                  <div className="w-12 h-12 relative bg-gray-100 rounded overflow-hidden">
                    {p.imageUrl && <Image src={p.imageUrl} alt={p.name} fill className="object-cover" sizes="48px" />}
                  </div>
                </td>
                <td className="px-4 py-3 font-medium">
                  {p.name}
                  {p.onSale && <span className="ml-2 inline-block bg-orange-100 text-orange-700 text-xs px-2 py-0.5 rounded font-bold">SALE</span>}
                </td>
                <td className="px-4 py-3 text-gray-600">{p.categoryName}</td>
                <td className="px-4 py-3">
                  {p.onSale ? (
                    <div>
                      <span className="text-orange-600 font-bold">Rs. {p.salePrice!.toFixed(2)}</span>
                      <span className="text-gray-400 line-through text-xs ml-1">Rs. {p.price.toFixed(2)}</span>
                    </div>
                  ) : (
                    <span>Rs. {p.price.toFixed(2)}</span>
                  )}
                  <span className="text-xs text-gray-400"> / {p.unit}</span>
                  {p.sellByWeight && (
                    <div className="text-xs text-emerald-600">
                      sold loose{p.minQuantity ? `, min ${p.minQuantity}${p.unit === "kg" || p.unit === "g" ? "g" : "ml"}` : ", any amount"}
                    </div>
                  )}
                </td>
                <td className={`px-4 py-3 ${p.stock < 10 ? "text-orange-600 font-medium" : ""}`}>{p.stock} {p.unit}</td>
                <td className="px-4 py-3">
                  <span className={`px-2 py-1 rounded-full text-xs ${p.isAvailable ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-600"}`}>
                    {p.isAvailable ? "Available" : "Hidden"}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <div className="flex gap-2">
                    <Link href={`/admin/products/${p.id}`} className="text-emerald-700 hover:underline text-sm">Edit</Link>
                    <DeleteProductButton id={p.id} />
                  </div>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={8} className="px-4 py-8 text-center text-gray-500">
                  No products match &quot;{query}&quot;.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
