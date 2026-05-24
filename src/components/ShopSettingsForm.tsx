"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import MapPicker from "./MapPicker";

type Config = {
  shopName: string; shopAddress: string;
  shopLat: number; shopLng: number;
  baseFee: number; perKmRate: number; minFee: number;
};

export default function ShopSettingsForm({ config }: { config: Config }) {
  const router = useRouter();
  const [form, setForm] = useState({
    shopName: config.shopName,
    shopAddress: config.shopAddress,
    shopLat: config.shopLat,
    shopLng: config.shopLng,
    baseFee: config.baseFee.toString(),
    perKmRate: config.perKmRate.toString(),
    minFee: config.minFee.toString(),
  });
  const [loading, setLoading] = useState(false);
  const [saved, setSaved] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true); setSaved(false);
    const res = await fetch("/api/admin/shop", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...form,
        baseFee: parseFloat(form.baseFee),
        perKmRate: parseFloat(form.perKmRate),
        minFee: parseFloat(form.minFee),
      }),
    });
    setLoading(false);
    if (res.ok) { setSaved(true); router.refresh(); }
  }

  // Sample fee preview
  const base = parseFloat(form.baseFee) || 0;
  const rate = parseFloat(form.perKmRate) || 0;
  const min = parseFloat(form.minFee) || 0;
  const at5km = Math.max(base + 5 * rate, min);
  const at10km = Math.max(base + 10 * rate, min);
  const at20km = Math.max(base + 20 * rate, min);

  return (
    <form onSubmit={submit} className="space-y-6">
      <div className="bg-white p-6 rounded-2xl shadow-sm border space-y-4">
        <h3 className="font-bold">Shop Details</h3>
        <div>
          <label className="block text-sm font-medium mb-1">Shop Name</label>
          <input required value={form.shopName} onChange={e => setForm({...form, shopName: e.target.value})}
            className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none" />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Shop Address</label>
          <input value={form.shopAddress} onChange={e => setForm({...form, shopAddress: e.target.value})}
            className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none" />
        </div>
        <div>
          <label className="block text-sm font-medium mb-2">Shop Location (pin on map)</label>
          <MapPicker onChange={(lat, lng) => setForm(prev => ({ ...prev, shopLat: lat, shopLng: lng }))} />
          <p className="text-xs text-gray-500 mt-1">Current: {form.shopLat.toFixed(5)}, {form.shopLng.toFixed(5)}</p>
        </div>
      </div>

      <div className="bg-white p-6 rounded-2xl shadow-sm border space-y-4">
        <h3 className="font-bold">Delivery Pricing</h3>
        <div className="grid grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium mb-1">Base Fee (Rs.)</label>
            <input required type="number" step="0.01" value={form.baseFee} onChange={e => setForm({...form, baseFee: e.target.value})}
              className="w-full px-4 py-2 border rounded-lg" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Per km (Rs.)</label>
            <input required type="number" step="0.01" value={form.perKmRate} onChange={e => setForm({...form, perKmRate: e.target.value})}
              className="w-full px-4 py-2 border rounded-lg" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Minimum Fee (Rs.)</label>
            <input required type="number" step="0.01" value={form.minFee} onChange={e => setForm({...form, minFee: e.target.value})}
              className="w-full px-4 py-2 border rounded-lg" />
          </div>
        </div>

        <div className="bg-emerald-50 p-4 rounded-lg text-sm">
          <p className="font-medium text-emerald-800 mb-2">Fee preview:</p>
          <div className="grid grid-cols-3 gap-3 text-emerald-900">
            <div className="text-center">
              <p className="text-xs">5 km</p>
              <p className="font-bold">Rs. {at5km.toFixed(0)}</p>
            </div>
            <div className="text-center">
              <p className="text-xs">10 km</p>
              <p className="font-bold">Rs. {at10km.toFixed(0)}</p>
            </div>
            <div className="text-center">
              <p className="text-xs">20 km</p>
              <p className="font-bold">Rs. {at20km.toFixed(0)}</p>
            </div>
          </div>
          <p className="text-xs text-emerald-700 mt-2 italic">Formula: Base + (km Ã— per-km rate), minimum {min}</p>
        </div>
      </div>

      {saved && <p className="text-green-600 text-sm">âœ“ Settings saved</p>}
      <button type="submit" disabled={loading}
        className="w-full bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white py-3 rounded-lg font-medium">
        {loading ? "Saving..." : "Save Settings"}
      </button>
    </form>
  );
}