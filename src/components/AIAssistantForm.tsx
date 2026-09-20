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

type FormState = {
  budget: string;
  people: string;
  requirement: string;
  latitude: number;
  longitude: number;
};

const INITIAL_FORM: FormState = {
  budget: "5000",
  people: "4",
  requirement: "rice, vegetables, dairy, fruits",
  latitude: 0,
  longitude: 0,
};

export default function AIAssistantForm() {
  const router = useRouter();
  const [form, setForm] = useState<FormState>(INITIAL_FORM);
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

  function updateForm(patch: Partial<FormState>) {
    setForm(prev => ({ ...prev, ...patch }));
  }

  const hasPinnedLocation = Boolean(form.latitude && form.longitude);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setResult(null);
    if (!hasPinnedLocation) {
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
    if (!res.ok) {
      setError("Failed to generate recommendations");
      return;
    }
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
        <h3 className="font-bold text-lg mb-2 text-gray-900">Tell us about your shopping</h3>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-1 text-gray-700">Total Budget (Rs.)</label>
            <input required type="number" min="100" value={form.budget}
              title="Total budget in rupees"
              placeholder="5000"
              onChange={e => updateForm({ budget: e.target.value })}
              className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none" />
            <p className="text-xs text-gray-500 mt-1">Includes delivery fee</p>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1 text-gray-700">Number of People</label>
            <input required type="number" min="1" max="20" value={form.people}
              title="Number of people to plan for"
              placeholder="4"
              onChange={e => updateForm({ people: e.target.value })}
              className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none" />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium mb-1 text-gray-700">Food Requirement</label>
          <textarea required rows={2} value={form.requirement}
            onChange={e => updateForm({ requirement: e.target.value })}
            placeholder="e.g. rice, vegetables, dairy, snacks"
            className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none" />
          <p className="text-xs text-gray-500 mt-1">Mention categories or items you need (rice, vegetables, fruits, dairy, beverages, snacks)</p>
        </div>

        <div className="space-y-3">
          <label className="block text-sm font-medium text-gray-700">Delivery Location</label>
          <div className="grid grid-cols-2 gap-3">
            <input value={address.line} placeholder="Street / house no."
              onChange={e => { setAddress(a => ({ ...a, line: e.target.value })); setGeocodeStatus("idle"); }}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none text-sm" />
            <input value={address.city} placeholder="City"
              onChange={e => { setAddress(a => ({ ...a, city: e.target.value })); setGeocodeStatus("idle"); }}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none text-sm" />
          </div>
          {geocodeStatus === "loading" && <p className="text-xs text-gray-400">Looking up your address...</p>}
          {geocodeStatus === "found" && <p className="text-xs text-emerald-600 font-medium">Location found — pin placed on map.</p>}
          {geocodeStatus === "notfound" && <p className="text-xs text-amber-600">Address not found — please pin manually on the map.</p>}
          <MapPicker
            onChange={(lat, lng) => updateForm({ latitude: lat, longitude: lng })}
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
          {loading ? "Generating recommendations..." : "Get AI Suggestions"}
        </button>
      </form>

      {result && (
        <div className="space-y-4">
          <div className="bg-white p-6 rounded-2xl shadow-sm border">
            <h3 className="font-bold text-lg mb-4 text-gray-900">Budget Breakdown</h3>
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
                {result.warnings.map((w, i) => <p key={i}>Warning: {w}</p>)}
              </div>
            )}
          </div>

          {result.suggestions.length > 0 ? (
            <>
              <div className="bg-white p-6 rounded-2xl shadow-sm border">
                <h3 className="font-bold text-lg mb-4 text-gray-900">Suggested Items ({result.suggestions.length})</h3>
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
                        <p className="text-xs text-gray-500">{s.categoryName} &middot; Rs. {s.unitPrice.toFixed(2)} per {s.unit}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-bold text-gray-900">{s.quantity} x {s.unit}</p>
                        <p className="text-xs text-emerald-700 font-medium">Rs. {s.lineTotal.toFixed(2)}</p>
                      </div>
                    </Link>
                  ))}
                </div>
                <div className="border-t mt-4 pt-4 space-y-1 text-sm text-gray-800">
                  <div className="flex justify-between"><span>Grocery Subtotal</span><span>Rs. {result.groceryTotal.toFixed(2)}</span></div>
                  <div className="flex justify-between"><span>Delivery Fee</span><span>Rs. {result.deliveryFee.toFixed(2)}</span></div>
                  <div className="flex justify-between font-bold text-base pt-2 border-t text-gray-900"><span>Grand Total</span><span>Rs. {result.grandTotal.toFixed(2)}</span></div>
                  <div className="flex justify-between text-xs text-gray-500">
                    <span>Remaining from your Rs. {form.budget} budget</span>
                    <span>Rs. {result.remainingBudget.toFixed(2)}</span>
                  </div>
                </div>
              </div>

              <button onClick={addAllToCart} disabled={adding || added}
                className="w-full bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white py-3 rounded-xl font-medium">
                {added ? "Added! Redirecting to cart..." : adding ? "Adding..." : `Add all ${result.suggestions.length} items to cart`}
              </button>

              <Link
                href={`/customer/products?q=${encodeURIComponent(form.requirement)}`}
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

function Stat({ label, value, sub, highlight }: { label: string; value: string; sub?: string; highlight?: boolean }) {
  return (
    <div className={`p-3 rounded-lg ${highlight ? "bg-emerald-50 border border-emerald-200" : "bg-gray-50"}`}>
      <p className="text-xs text-gray-500">{label}</p>
      <p className={`font-bold ${highlight ? "text-emerald-700" : "text-gray-900"}`}>{value}</p>
      {sub && <p className="text-xs text-gray-400">{sub}</p>}
    </div>
  );
}