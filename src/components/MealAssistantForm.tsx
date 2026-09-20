"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import MapPicker from "./MapPicker";

type Suggestion = {
  productId: string;
  productName: string;
  imageUrl: string | null;
  unit: string;
  unitPrice: number;
  quantity: number;
  quantityLabel: string;
  lineTotal: number;
  categoryName: string;
};

type Result = {
  meal: string;
  ingredients: string[];
  suggestions: Suggestion[];
  groceryTotal: number;
  deliveryFee: number;
  grandTotal: number;
  remainingBudget: number;
  budget: number;
  notFound: string[];
  message: string;
  distance: number;
  usedFallback: boolean;
};

export default function MealAssistantForm() {
  const router = useRouter();
  const [form, setForm] = useState({
    meal: "Chicken Biriyani",
    people: "4",
    budget: "5000",
    latitude: 0,
    longitude: 0,
  });
  const [address, setAddress] = useState({ line: "", city: "" });
  const [geocodedPosition, setGeocodedPosition] = useState<[number, number] | null>(null);
  const [geocodeStatus, setGeocodeStatus] = useState<"idle" | "loading" | "found" | "notfound">("idle");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState("");
  const [adding, setAdding] = useState(false);
  const [added, setAdded] = useState(false);

  // Auto-geocode when address + city filled (skip if we already have a confirmed pin
  // from GPS/map — that's more accurate than re-deriving it from text, and prevents the
  // pin from jumping right after reverse-geocode auto-fills these same fields).
  useEffect(() => {
    if (!address.line.trim() || !address.city.trim()) return;
    if (form.latitude && form.longitude) return;
    setGeocodeStatus("loading");
    const t = setTimeout(async () => {
      try {
        const query = encodeURIComponent(`${address.line}, ${address.city}, Sri Lanka`);
        const res = await fetch(`https://nominatim.openstreetmap.org/search?q=${query}&format=json&limit=1&countrycodes=lk`, { headers: { "Accept-Language": "en" } });
        const data = await res.json();
        if (data.length > 0) {
          const lat = parseFloat(data[0].lat);
          const lng = parseFloat(data[0].lon);
          // Only move the pin here - MapPicker's externalPosition effect is what actually
          // commits latitude/longitude to the form, since it's the one place that checks the
          // point is within the real 30km delivery circle before accepting it. Writing the
          // coordinate directly here would let a geocoded address outside that circle silently
          // slip through even though the map shows an "outside delivery area" warning.
          setGeocodedPosition([lat, lng]);
          setGeocodeStatus("found");
        } else {
          setGeocodeStatus("notfound");
        }
      } catch { setGeocodeStatus("notfound"); }
    }, 800);
    return () => clearTimeout(t);
  }, [address.line, address.city]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setResult(null);
    if (!form.latitude || !form.longitude) {
      setError("Please enter your address so your location can be found, or pin it manually on the map.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/ai-meal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          meal: form.meal,
          people: Number(form.people),
          budget: Number(form.budget),
          latitude: form.latitude,
          longitude: form.longitude,
        }),
      });
      if (!res.ok) {
        setError("Failed to get AI suggestions. Try again.");
        setLoading(false);
        return;
      }
      const data = await res.json();
      setResult(data);
    } catch {
      setError("Network error. Please try again.");
    }
    setLoading(false);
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
      <div className="bg-purple-50 border border-purple-200 rounded-xl p-4">
        <p className="text-sm text-purple-900">
          <strong>Powered by Google Gemini AI:</strong> Tell us what you want to cook,
          and our AI will suggest the ingredients within your budget.
        </p>
      </div>

      <form onSubmit={submit} className="bg-white p-6 rounded-2xl shadow-sm border space-y-4">
        <h3 className="font-bold text-lg mb-2 text-gray-900">What do you want to cook?</h3>

        <div>
          <label className="block text-sm font-medium mb-1 text-gray-700">Meal / Dish</label>
          <input required value={form.meal}
            onChange={e => setForm({ ...form, meal: e.target.value })}
            placeholder="e.g. Chicken Biriyani, Kottu, Fried Rice, String Hoppers"
            className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500 focus:outline-none" />
          <p className="text-xs text-gray-500 mt-1">Try: Biriyani, Kottu, Fried Rice, Curry, Pasta, etc.</p>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-1 text-gray-700">For how many people?</label>
            <input required type="number" min="1" max="20" value={form.people}
              title="Number of people to plan for"
              placeholder="4"
              onChange={e => setForm({ ...form, people: e.target.value })}
              className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500 focus:outline-none" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1 text-gray-700">Total Budget (Rs.)</label>
            <input required type="number" min="500" value={form.budget}
              title="Total budget in rupees"
              placeholder="5000"
              onChange={e => setForm({ ...form, budget: e.target.value })}
              className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500 focus:outline-none" />
            <p className="text-xs text-gray-500 mt-1">Includes delivery fee</p>
          </div>
        </div>

        <div className="space-y-3">
          <label className="block text-sm font-medium text-gray-700">Delivery Location</label>
          <div className="grid grid-cols-2 gap-3">
            <input value={address.line} placeholder="Street / house no."
              onChange={e => { setAddress(a => ({ ...a, line: e.target.value })); setGeocodeStatus("idle"); }}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:outline-none text-sm" />
            <input value={address.city} placeholder="City"
              onChange={e => { setAddress(a => ({ ...a, city: e.target.value })); setGeocodeStatus("idle"); }}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:outline-none text-sm" />
          </div>
          {geocodeStatus === "loading" && <p className="text-xs text-gray-400">Looking up your address...</p>}
          {geocodeStatus === "found" && <p className="text-xs text-emerald-600 font-medium">Location found — pin placed on map.</p>}
          {geocodeStatus === "notfound" && <p className="text-xs text-amber-600">Address not found — please pin manually on the map.</p>}
          <MapPicker
            onChange={(lat, lng) => setForm(prev => ({ ...prev, latitude: lat, longitude: lng }))}
            externalPosition={geocodedPosition}
            onAddressFound={(line, city) =>
              setAddress(prev => ({
                line: prev.line.trim() ? prev.line : line,
                city: prev.city.trim() ? prev.city : city,
              }))
            }
          />
        </div>

        {error && <p className="text-red-600 text-sm">{error}</p>}

        <button type="submit" disabled={loading}
          className="w-full bg-gradient-to-r from-purple-600 to-emerald-600 hover:opacity-90 disabled:opacity-50 text-white py-3 rounded-lg font-medium">
          {loading ? "AI is thinking..." : "Get AI Meal Suggestions"}
        </button>
      </form>

      {result && (
        <div className="space-y-4">
          <div className="bg-white p-6 rounded-2xl shadow-sm border">
            <h3 className="font-bold text-lg mb-2 text-gray-900">
              AI Suggestions for: {result.meal}
            </h3>
            {result.usedFallback && (
              <div className="bg-orange-50 border border-orange-200 rounded-lg p-3 mb-4">
                <p className="text-xs text-orange-800">
                  Our AI service couldn&apos;t be reached right now, so we&apos;re showing basic staple ingredients instead of a meal-specific list. Try again in a moment.
                </p>
              </div>
            )}
            <p className="text-sm text-gray-600 mb-4">
              Gemini AI identified these ingredients:
            </p>
            <div className="flex flex-wrap gap-2 mb-4">
              {result.ingredients.map((ing, i) => (
                <span key={i} className="bg-purple-100 text-purple-700 text-xs px-3 py-1 rounded-full">
                  {ing}
                </span>
              ))}
            </div>
          </div>

          {result.suggestions.length > 0 ? (
            <>
              <div className="bg-white p-6 rounded-2xl shadow-sm border">
                <h3 className="font-bold text-lg mb-4 text-gray-900">
                  Available Items ({result.suggestions.length})
                </h3>
                <div className="space-y-3">
                  {result.suggestions.map((s) => (
                    <Link
                      key={s.productId}
                      href={`/customer/products/${s.productId}`}
                      className="flex gap-3 items-center border-b pb-3 last:border-0 hover:bg-gray-50 rounded-lg transition px-2 -mx-2"
                    >
                      <div className="w-14 h-14 relative bg-gray-100 rounded-lg overflow-hidden shrink-0">
                        {s.imageUrl && <Image src={s.imageUrl} alt={s.productName} fill className="object-cover" sizes="56px" />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-sm text-gray-900">{s.productName}</p>
                        <p className="text-xs text-gray-500">{s.categoryName} - Rs. {s.unitPrice.toFixed(2)} per {s.unit}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-bold text-gray-900">{s.quantityLabel}</p>
                        <p className="text-xs text-emerald-700 font-medium">Rs. {s.lineTotal.toFixed(2)}</p>
                      </div>
                    </Link>
                  ))}
                </div>
                <div className="border-t mt-4 pt-4 space-y-1 text-sm text-gray-800">
                  <div className="flex justify-between"><span>Grocery Subtotal</span><span>Rs. {result.groceryTotal.toFixed(2)}</span></div>
                  <div className="flex justify-between"><span>Delivery Fee ({result.distance} km)</span><span>Rs. {result.deliveryFee.toFixed(2)}</span></div>
                  <div className="flex justify-between font-bold text-base pt-2 border-t text-gray-900">
                    <span>Grand Total</span>
                    <span>Rs. {result.grandTotal.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-xs text-gray-500">
                    <span>Remaining from Rs. {result.budget} budget</span>
                    <span>Rs. {result.remainingBudget.toFixed(2)}</span>
                  </div>
                </div>
              </div>

              {result.notFound.length > 0 && (
                <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4">
                  <p className="text-sm font-medium text-yellow-900 mb-1">
                    Not available in our shop:
                  </p>
                  <p className="text-xs text-yellow-800">{result.notFound.join(", ")}</p>
                </div>
              )}

              <button onClick={addAllToCart} disabled={adding || added}
                className="w-full bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white py-3 rounded-xl font-medium">
                {added ? "Added! Redirecting..." : adding ? "Adding..." : `Add all ${result.suggestions.length} items to cart`}
              </button>

              <Link
                href={`/customer/products?q=${encodeURIComponent(result.meal)}`}
                className="block w-full text-center border border-emerald-600 text-emerald-700 hover:bg-emerald-50 py-3 rounded-xl font-medium"
              >
                Browse matching products
              </Link>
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