"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import MapPicker from "./MapPicker";
import PaymentGatewayForm from "./PaymentGatewayForm";

type Item = { id: string; name: string; qty: number; total: number };

export default function CheckoutForm({ defaultName, subtotal, items, shopName }: { defaultName: string; subtotal: number; items: Item[]; shopName: string }) {
  const router = useRouter();
  const [form, setForm] = useState({
    fullName: defaultName, phone: "", addressLine: "", city: "", postalCode: "",
    paymentMethod: "COD", latitude: 0, longitude: 0,
  });
  const [feeInfo, setFeeInfo] = useState<{ fee: number; distance: number; isFree: boolean; freeDeliveryAbove: number } | null>(null);
  const [feeLoading, setFeeLoading] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showPayment, setShowPayment] = useState(false);

  useEffect(() => {
    if (!form.latitude || !form.longitude) return;
    setFeeLoading(true);
    const t = setTimeout(async () => {
      const res = await fetch("/api/delivery-fee", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lat: form.latitude, lng: form.longitude, subtotal }),
      });
      if (res.ok) setFeeInfo(await res.json());
      setFeeLoading(false);
    }, 400);
    return () => clearTimeout(t);
  }, [form.latitude, form.longitude, subtotal]);

  function validate(): boolean {
    if (!form.latitude || !form.longitude) {
      setError("Please pin your delivery location on the map");
      return false;
    }
    if (!form.fullName || !form.phone || !form.addressLine || !form.city) {
      setError("Please fill in all required fields");
      return false;
    }
    return true;
  }

  async function placeOrder(cardInfo?: { brand: string; last4: string }) {
    setLoading(true); setError("");
    const res = await fetch("/api/orders", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...form,
        cardBrand: cardInfo?.brand,
        cardLast4: cardInfo?.last4,
        paymentStatus: cardInfo ? "PAID" : "PENDING",
      }),
    });
    setLoading(false);
    if (!res.ok) { setError("Failed to place order"); toast.error("Order failed"); return; }
    const data = await res.json();
    toast.success("Order placed successfully!");
    router.push(`/customer/orders/success?orderNumber=${data.orderNumber}`);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!validate()) return;
    if (form.paymentMethod === "ONLINE") {
      setShowPayment(true);
    } else {
      await placeOrder();
    }
  }

  const fee = feeInfo?.fee ?? 0;
  const total = subtotal + fee;
  const amountUntilFree = feeInfo ? Math.max(0, feeInfo.freeDeliveryAbove - subtotal) : 0;

  if (showPayment) {
    return (
      <div className="grid md:grid-cols-3 gap-6">
        <div className="md:col-span-2">
          <PaymentGatewayForm
            total={total}
            onSubmit={async (cardData) => { await placeOrder(cardData); }}
            onCancel={() => setShowPayment(false)}
          />
        </div>
        <OrderSummary items={items} subtotal={subtotal} fee={fee} feeLoading={feeLoading} feeInfo={feeInfo} shopName={shopName} amountUntilFree={amountUntilFree} />
      </div>
    );
  }

  return (
    <div className="grid md:grid-cols-3 gap-6">
      <form onSubmit={handleSubmit} className="md:col-span-2 bg-white p-6 rounded-2xl shadow-sm border space-y-4">
        <h3 className="font-bold text-lg mb-2 text-gray-900">Delivery Information</h3>

        <div>
          <label className="block text-sm font-medium mb-1 text-gray-700">Full Name</label>
          <input required value={form.fullName} onChange={e => setForm({...form, fullName: e.target.value})}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none" />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1 text-gray-700">Phone Number</label>
          <input required type="tel" placeholder="07X XXX XXXX" value={form.phone} onChange={e => setForm({...form, phone: e.target.value})}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none" />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1 text-gray-700">Address</label>
          <input required value={form.addressLine} onChange={e => setForm({...form, addressLine: e.target.value})}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none" />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-1 text-gray-700">City</label>
            <input required value={form.city} onChange={e => setForm({...form, city: e.target.value})}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1 text-gray-700">Postal Code</label>
            <input value={form.postalCode} onChange={e => setForm({...form, postalCode: e.target.value})}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none" />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium mb-2 text-gray-700">Pin Your Location on Map</label>
          <MapPicker onChange={(lat, lng) => setForm(prev => ({ ...prev, latitude: lat, longitude: lng }))} />
        </div>

        <div className="pt-2">
          <label className="block text-sm font-medium mb-2 text-gray-700">Payment Method</label>
          <div className="space-y-2">
            <label className="flex items-center gap-3 p-3 border-2 rounded-lg cursor-pointer hover:bg-gray-50 transition has-[:checked]:border-emerald-500 has-[:checked]:bg-emerald-50">
              <input type="radio" name="payment" value="COD" checked={form.paymentMethod === "COD"}
                onChange={e => setForm({...form, paymentMethod: e.target.value})} className="w-5 h-5" />
              <div className="flex-1">
                <p className="font-medium text-gray-900">Cash on Delivery</p>
                <p className="text-sm text-gray-600">Pay with cash when your order arrives</p>
              </div>
              <span className="text-2xl">&#128181;</span>
            </label>
            <label className="flex items-center gap-3 p-3 border-2 rounded-lg cursor-pointer hover:bg-gray-50 transition has-[:checked]:border-emerald-500 has-[:checked]:bg-emerald-50">
              <input type="radio" name="payment" value="ONLINE" checked={form.paymentMethod === "ONLINE"}
                onChange={e => setForm({...form, paymentMethod: e.target.value})} className="w-5 h-5" />
              <div className="flex-1">
                <p className="font-medium text-gray-900">Card Payment</p>
                <p className="text-sm text-gray-600">Visa, Mastercard, American Express</p>
              </div>
              <div className="flex gap-1">
                <span className="bg-blue-600 text-white text-xs font-bold px-2 py-1 rounded">VISA</span>
                <span className="bg-red-600 text-white text-xs font-bold px-2 py-1 rounded">MC</span>
              </div>
            </label>
          </div>
        </div>

        {error && <p className="text-red-600 text-sm">{error}</p>}

        <button type="submit" disabled={loading || !feeInfo}
          className="w-full bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white py-3 rounded-lg font-medium text-lg">
          {loading ? "Processing..." : !feeInfo ? "Pin location to continue" : form.paymentMethod === "ONLINE" ? `Continue to Payment - Rs. ${total.toFixed(2)}` : `Place Order - Rs. ${total.toFixed(2)}`}
        </button>
      </form>

      <OrderSummary items={items} subtotal={subtotal} fee={fee} feeLoading={feeLoading} feeInfo={feeInfo} shopName={shopName} amountUntilFree={amountUntilFree} />
    </div>
  );
}

function OrderSummary({ items, subtotal, fee, feeLoading, feeInfo, shopName, amountUntilFree }: { items: Item[]; subtotal: number; fee: number; feeLoading: boolean; feeInfo: { fee: number; distance: number; isFree: boolean; freeDeliveryAbove: number } | null; shopName: string; amountUntilFree: number }) {
  const total = subtotal + fee;
  return (
    <div className="bg-white p-6 rounded-2xl shadow-sm border h-fit">
      <h3 className="font-bold text-lg mb-4 text-gray-900">Order Summary</h3>
      <div className="space-y-2 text-sm mb-4 text-gray-800">
        {items.map((i) => (
          <div key={i.id} className="flex justify-between">
            <span className="truncate">{i.name} x {i.qty}</span>
            <span>Rs. {i.total.toFixed(2)}</span>
          </div>
        ))}
      </div>
      <div className="border-t pt-3 space-y-2 text-sm text-gray-800">
        <div className="flex justify-between"><span>Subtotal</span><span>Rs. {subtotal.toFixed(2)}</span></div>
        <div className="flex justify-between">
          <span>Delivery from {shopName}</span>
          <span>
            {feeLoading ? "..." :
              feeInfo?.isFree ? <span className="text-green-600 font-bold">FREE</span> :
              feeInfo ? `Rs. ${fee.toFixed(2)}` : "Pin location"}
          </span>
        </div>
        {feeInfo && feeInfo.distance > 0 && <div className="text-xs text-gray-500 text-right">Distance: {feeInfo.distance} km</div>}
        {feeInfo && !feeInfo.isFree && amountUntilFree > 0 && amountUntilFree < 10000 && (
          <div className="bg-yellow-50 border border-yellow-200 text-yellow-800 text-xs p-2 rounded">
            Add <strong>Rs. {amountUntilFree.toFixed(0)}</strong> more for FREE delivery!
          </div>
        )}
        <div className="flex justify-between font-bold text-lg pt-2 border-t text-gray-900"><span>Total</span><span className="text-emerald-700">Rs. {total.toFixed(2)}</span></div>
      </div>
    </div>
  );
}