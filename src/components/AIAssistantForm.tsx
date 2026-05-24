"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import MapPicker from "./MapPicker";

type Suggestion = {
  productId: string;
  productName: string;
  imageUrl: string | null;
  unit: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
  categoryName: string;
};

type Result = {
  suggestions: Suggestion[];
  groceryBudget: number;
  groceryTotal: number;
  deliveryFee: number;
  distance: number;
  grandTotal: number;
  remainingBudget: number;
  message: string;
  categoriesDetected: string[];
  warnings: string[];
};

export default function AIAssistantForm() {
  const router = useRouter();
  const [form, setForm] = useState({
    budget: "5000", people: "4",
    requirement: "rice, vegetables, dairy, fruits",
    latitude: 0, longitude: 0,
  });
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState("");
  const [adding, setAdding] = useState(false);
  const [added, setAdded] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(""); setResult(null);
    if (!form.latitude || !form.longitude) {
      setError("Please pin your delivery location on the map");
      return;
    }
    setLoading(true);
    const res = await fetch("/api/ai-recommend", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        budget: Number(form.budget),
        people: Number(form.people),
        requirement: form.requirement,
        latitude: form.latitude,
        longitude: form.longitude,
      }),
    });
    setLoading(false);
    if (!res.ok) { setError("Failed to generate recommendations"); return; }
    const data = await res.json();
    setResult(data);
  }

  async function addAllToCart() {
    if (!result) return;
    setAdding(true);
    const res = await fetch("/api/cart/bulk", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        items: result.suggestions.map(s => ({ productId: s.productId, quantity: s.quantity })),
      }),
    });
    setAdding(false);
    if (res.ok) {
      setAdded(true);
      setTimeout(() => router.push("/customer/cart"), 1200);
    }
  }

  return (
    <div className="space-y-6">
      <form onSubmit={submit} className="bg-white p-6 rounded-2xl shadow-sm border space-y-4">
        <h3 className="font-bold text-lg mb-2">Tell us about your shopping</h3>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-1">Total Budget (Rs.)</label>
            <input required type="number" min="100" value={form.budget} onChange={e => setForm({...form, budget: e.target.value})}
              className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none" />
            <p className="text-xs text-gray-500 mt-1">Includes delivery fee</p>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Number of People</label>
            <input required type="number" min="1" max="20" value={form.people} onChange={e => setForm({...form, people: e.target.value})}
              className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none" />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">Food Requirement</label>
          <textarea required rows={2} value={form.requirement} onChange={e => setForm({...form, requirement: e.target.value})}
            placeholder="e.g. rice, vegetables, dairy, snacks"
            className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none" />
          <p className="text-xs text-gray-500 mt-1">Mention categories or items you need (rice, vegetables, fruits, dairy, beverages, snacks)</p>
        </div>

        <div>
          <label className="block text-sm font-medium mb-2">Delivery Location</label>
          <MapPicker onChange={(lat, lng) => setForm(prev => ({ ...prev, latitude: lat, longitude: lng }))} />
        </div>

        {error && <p className="text-red-600 text-sm">{error}</p>}

        <button type="submit" disabled={loading}
          className="w-full bg-gradient-to-r from-purple-600 to-emerald-600 hover:opacity-90 disabled:opacity-50 text-white py-3 rounded-lg font-medium">
          {loading ? "Generating recommendations..." : "âœ¨ Get AI Suggestions"}
        </button>
      </form>

      {result && (
        <div className="space-y-4">
          {/* Budget breakdown */}
          <div className="bg-white p-6 rounded-2xl shadow-sm border">
            <h3 className="font-bold text-lg mb-4">Budget Breakdown</h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
              <Stat label="Total Budget" value={`Rs. ${form.budget}`} />
              <Stat label="Delivery Fee" value={`Rs. ${result.deliveryFee.toFixed(0)}`} sub={`${result.distance} km`} />
              <Stat label="Grocery Budget" value={`Rs. ${result.groceryBudget.toFixed(0)}`} highlight />
              <Stat label="Spent on Items" value={`Rs. ${result.groceryTotal.toFixed(0)}`} />
            </div>
            {result.categoriesDetected.length > 0 && (
              <div className="mt-3 text-xs text-gray-500">
                Categories detected: {result.categoriesDetected.join(", ")}
              </div>
            )}
            {result.warnings.length > 0 && (
              <div className="mt-3 bg-yellow-50 p-3 rounded text-xs text-yellow-800">
                {result.warnings.map((w, i) => <p key={i}>âš  {w}</p>)}
              </div>
            )}
          </div>

          {/* Suggested items */}
          {result.suggestions.length > 0 ? (
            <>
              <div className="bg-white p-6 rounded-2xl shadow-sm border">
                <h3 className="font-bold text-lg mb-4">Suggested Items ({result.suggestions.length})</h3>
                <div className="space-y-3">
                  {result.suggestions.map((s) => (
                    <div key={s.productId} className="flex gap-3 items-center border-b pb-3 last:border-0">
                      <div className="w-14 h-14 relative bg-gray-100 rounded-lg overflow-hidden shrink-0">
                        {s.imageUrl && <Image src={s.imageUrl} alt={s.productName} fill className="object-cover" sizes="56px" />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-sm">{s.productName}</p>
                        <p className="text-xs text-gray-500">{s.categoryName} Â· Rs. {s.unitPrice.toFixed(2)} per {s.unit}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-bold">{s.quantity} Ã— {s.unit}</p>
                        <p className="text-xs text-emerald-700 font-medium">Rs. {s.lineTotal.toFixed(2)}</p>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="border-t mt-4 pt-4 space-y-1 text-sm">
                  <div className="flex justify-between"><span>Grocery Subtotal</span><span>Rs. {result.groceryTotal.toFixed(2)}</span></div>
                  <div className="flex justify-between"><span>Delivery Fee</span><span>Rs. {result.deliveryFee.toFixed(2)}</span></div>
                  <div className="flex justify-between font-bold text-base pt-2 border-t"><span>Grand Total</span><span>Rs. {result.grandTotal.toFixed(2)}</span></div>
                  <div className="flex justify-between text-xs text-gray-500">
                    <span>Remaining from your Rs. {form.budget} budget</span>
                    <span>Rs. {result.remainingBudget.toFixed(2)}</span>
                  </div>
                </div>
              </div>

              <button onClick={addAllToCart} disabled={adding || added}
                className="w-full bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white py-3 rounded-xl font-medium">
                {added ? "âœ“ Added! Redirecting to cart..." : adding ? "Adding..." : `Add all ${result.suggestions.length} items to cart`}
              </button>
            </>
          ) : (
            <div className="bg-white p-12 rounded-2xl shadow-sm border text-center">
              <p className="text-gray-500">{result.message}</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function Stat({ label, value, sub, highlight }: { label: string; value: string; sub?: string; highlight?: boolean }) {
  return (
    <div className={`p-3 rounded-lg ${highlight ? "bg-emerald-50 border border-emerald-200" : "bg-gray-50"}`}>
      <p className="text-xs text-gray-500">{label}</p>
      <p className={`font-bold ${highlight ? "text-emerald-700" : "text-gray-900"}`}>{value}</p>
      {sub && <p className="text-xs text-gray-400">{sub}</p>}
    </div>
  );
}