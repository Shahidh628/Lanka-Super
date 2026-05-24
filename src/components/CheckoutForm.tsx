"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import MapPicker from "./MapPicker";

type Item = { id: string; name: string; qty: number; total: number };

export default function CheckoutForm({ defaultName, subtotal, items, shopName }: { defaultName: string; subtotal: number; items: Item[]; shopName: string }) {
  const router = useRouter();
  const [form, setForm] = useState({
    fullName: defaultName, phone: "", addressLine: "", city: "", postalCode: "",
    paymentMethod: "COD", latitude: 0, longitude: 0,
  });
  const [feeInfo, setFeeInfo] = useState<{ fee: number; distance: number } | null>(null);
  const [feeLoading, setFeeLoading] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Recalculate fee whenever location changes
  useEffect(() => {
    if (!form.latitude || !form.longitude) return;
    setFeeLoading(true);
    const t = setTimeout(async () => {
      const res = await fetch("/api/delivery-fee", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lat: form.latitude, lng: form.longitude }),
      });
      if (res.ok) setFeeInfo(await res.json());
      setFeeLoading(false);
    }, 400);
    return () => clearTimeout(t);
  }, [form.latitude, form.longitude]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.latitude || !form.longitude) {
      setError("Please pin your delivery location on the map");
      return;
    }
    setLoading(true); setError("");
    const res = await fetch("/api/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    setLoading(false);
    if (!res.ok) { setError("Failed to place order"); return; }
    const data = await res.json();
    router.push(`/customer/orders/success?orderNumber=${data.orderNumber}`);
  }

  const fee = feeInfo?.fee ?? 0;
  const total = subtotal + fee;

  return (
    <div className="grid md:grid-cols-3 gap-6">
      <form onSubmit={handleSubmit} className="md:col-span-2 bg-white p-6 rounded-2xl shadow-sm border space-y-4">
        <h3 className="font-bold text-lg mb-2">Delivery Information</h3>

        <div>
          <label className="block text-sm font-medium mb-1">Full Name</label>
          <input required value={form.fullName} onChange={e => setForm({...form, fullName: e.target.value})}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none" />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Phone Number</label>
          <input required type="tel" placeholder="07X XXX XXXX" value={form.phone} onChange={e => setForm({...form, phone: e.target.value})}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none" />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Address</label>
          <input required value={form.addressLine} onChange={e => setForm({...form, addressLine: e.target.value})}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none" />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-1">City</label>
            <input required value={form.city} onChange={e => setForm({...form, city: e.target.value})}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Postal Code</label>
            <input value={form.postalCode} onChange={e => setForm({...form, postalCode: e.target.value})}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none" />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium mb-2">Pin Your Location on Map</label>
          <MapPicker onChange={(lat, lng) => setForm(prev => ({ ...prev, latitude: lat, longitude: lng }))} />
        </div>

        <div className="pt-2">
          <label className="block text-sm font-medium mb-2">Payment Method</label>
          <div className="space-y-2">
            <label className="flex items-center gap-3 p-3 border rounded-lg cursor-pointer hover:bg-gray-50">
              <input type="radio" name="payment" value="COD" checked={form.paymentMethod === "COD"}
                onChange={e => setForm({...form, paymentMethod: e.target.value})} />
              <div>
                <p className="font-medium">Cash on Delivery</p>
                <p className="text-sm text-gray-500">Pay when you receive your order</p>
              </div>
            </label>
            <label className="flex items-center gap-3 p-3 border rounded-lg cursor-pointer hover:bg-gray-50 opacity-60">
              <input type="radio" name="payment" value="ONLINE" checked={form.paymentMethod === "ONLINE"}
                onChange={e => setForm({...form, paymentMethod: e.target.value})} />
              <div>
                <p className="font-medium">Online Payment</p>
                <p className="text-sm text-gray-500">Coming soon</p>
              </div>
            </label>
          </div>
        </div>

        {error && <p className="text-red-600 text-sm">{error}</p>}

        <button type="submit" disabled={loading || !feeInfo}
          className="w-full bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white py-3 rounded-lg font-medium">
          {loading ? "Placing order..." : !feeInfo ? "Pin location to continue" : `Place Order Â· Rs. ${total.toFixed(2)}`}
        </button>
      </form>

      <div className="bg-white p-6 rounded-2xl shadow-sm border h-fit">
        <h3 className="font-bold text-lg mb-4">Order Summary</h3>
        <div className="space-y-2 text-sm mb-4">
          {items.map((i) => (
            <div key={i.id} className="flex justify-between">
              <span className="truncate">{i.name} Ã— {i.qty}</span>
              <span>Rs. {i.total.toFixed(2)}</span>
            </div>
          ))}
        </div>
        <div className="border-t pt-3 space-y-2 text-sm">
          <div className="flex justify-between"><span>Subtotal</span><span>Rs. {subtotal.toFixed(2)}</span></div>
          <div className="flex justify-between">
            <span>Delivery from {shopName}</span>
            <span>{feeLoading ? "..." : feeInfo ? `Rs. ${fee.toFixed(2)}` : "Pin location"}</span>
          </div>
          {feeInfo && <div className="text-xs text-gray-500 text-right">Distance: {feeInfo.distance} km</div>}
          <div className="flex justify-between font-bold pt-2 border-t"><span>Total</span><span>Rs. {total.toFixed(2)}</span></div>
        </div>
      </div>
    </div>
  );
}