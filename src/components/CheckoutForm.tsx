"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import MapPicker from "./MapPicker";
import PaymentGatewayForm from "./PaymentGatewayForm";

type Item = { id: string; name: string; qty: number; total: number };

// Loads PayHere's hosted checkout script once and resolves when window.payhere is ready.
let payhereScriptPromise: Promise<void> | null = null;
function loadPayhereScript(): Promise<void> {
  if (typeof window !== "undefined" && (window as unknown as { payhere?: unknown }).payhere) {
    return Promise.resolve();
  }
  if (!payhereScriptPromise) {
    payhereScriptPromise = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "https://www.payhere.lk/lib/payhere.js";
      script.async = true;
      script.onload = () => resolve();
      script.onerror = () => {
        // Don't cache a failed load — a transient network blip shouldn't permanently
        // block payment for the rest of the session; let the next attempt retry.
        payhereScriptPromise = null;
        reject(new Error("Could not load the payment gateway. Check your connection and try again."));
      };
      document.body.appendChild(script);
    });
  }
  return payhereScriptPromise;
}

type PayhereWindow = Window & {
  payhere: {
    onCompleted?: (orderId: string) => void;
    onDismissed?: () => void;
    onError?: (message: string) => void;
    startPayment: (payload: Record<string, unknown>) => void;
  };
};

export default function CheckoutForm({ defaultName, subtotal, items, shopName, payhereEnabled }: { defaultName: string; subtotal: number; items: Item[]; shopName: string; payhereEnabled: boolean }) {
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
  const [geocodedPosition, setGeocodedPosition] = useState<[number, number] | null>(null);
  const [geocodeStatus, setGeocodeStatus] = useState<"idle" | "loading" | "found" | "notfound">("idle");

  // Auto-geocode when address + city are filled in (skip if we already have a
  // confirmed pin from GPS/map — that's more accurate than re-deriving it from text).
  useEffect(() => {
    const address = form.addressLine.trim();
    const city = form.city.trim();
    if (!address || !city) return;
    if (form.latitude && form.longitude) return;

    setGeocodeStatus("loading");
    const t = setTimeout(async () => {
      try {
        const query = encodeURIComponent(`${address}, ${city}, Sri Lanka`);
        const res = await fetch(
          `https://nominatim.openstreetmap.org/search?q=${query}&format=json&limit=1&countrycodes=lk`,
          { headers: { "Accept-Language": "en" } }
        );
        const data = await res.json();
        if (data.length > 0) {
          const lat = parseFloat(data[0].lat);
          const lng = parseFloat(data[0].lon);
          // Only move the pin here - MapPicker's externalPosition effect is what actually
          // commits latitude/longitude to the form, since it's the one place that checks the
          // point is within the real 30km delivery circle before accepting it. Writing the
          // coordinate directly here would let a geocoded address outside that circle silently
          // slip into the order even though the map shows an "outside delivery area" warning.
          setGeocodedPosition([lat, lng]);
          setGeocodeStatus("found");
        } else {
          setGeocodeStatus("notfound");
        }
      } catch {
        setGeocodeStatus("notfound");
      }
    }, 800);
    return () => clearTimeout(t);
  }, [form.addressLine, form.city]);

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
      setError("Please enter your address so your location can be found, or pin it on the map manually.");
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
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      const message = data.error || "Failed to place order";
      setError(message);
      toast.error(message);
      return;
    }
    const data = await res.json();
    toast.success("Order placed successfully!");
    router.push(`/customer/orders/success?orderNumber=${data.orderNumber}`);
  }

  // Real PayHere sandbox flow: create the order up front (payment PENDING), get a signed
  // payment request from the server, then hand off to PayHere's own hosted checkout popup —
  // we never see or handle the actual card details. The order is only marked PAID once
  // PayHere's server-to-server notify_url call is verified (see /api/payments/payhere/notify);
  // the onCompleted callback below is just for redirecting the customer, not for confirming payment.
  async function payWithPayhere() {
    setLoading(true); setError("");
    try {
      const orderRes = await fetch("/api/orders", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, paymentStatus: "PENDING" }),
      });
      const orderData = await orderRes.json().catch(() => ({}));
      if (!orderRes.ok) throw new Error(orderData.error || "Failed to create order");

      const hashRes = await fetch("/api/payments/payhere/hash", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId: orderData.id }),
      });
      const pay = await hashRes.json().catch(() => ({}));
      if (!hashRes.ok) throw new Error(pay.error || "Could not start payment");

      await loadPayhereScript();
      const payhere = (window as unknown as PayhereWindow).payhere;

      payhere.onCompleted = () => {
        toast.success("Payment successful!");
        router.push(`/customer/orders/success?orderNumber=${orderData.orderNumber}`);
      };
      payhere.onDismissed = () => {
        setLoading(false);
        toast("Payment was not completed — your order is saved as pending. You can retry from My Orders.");
      };
      payhere.onError = (message: string) => {
        setLoading(false);
        setError(`Payment error: ${message}`);
      };

      payhere.startPayment({
        sandbox: true,
        merchant_id: pay.merchantId,
        return_url: pay.returnUrl,
        cancel_url: pay.cancelUrl,
        notify_url: pay.notifyUrl,
        order_id: pay.orderId,
        items: pay.items,
        amount: pay.amount,
        currency: pay.currency,
        hash: pay.hash,
        first_name: pay.firstName,
        last_name: pay.lastName,
        email: pay.email,
        phone: pay.phone,
        address: pay.address,
        city: pay.city,
        country: pay.country,
      });
    } catch (err) {
      setLoading(false);
      setError(err instanceof Error ? err.message : "Failed to start payment");
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (loading) return; // guard against a rapid double-submit creating two orders
    setError("");
    if (!validate()) return;
    if (form.paymentMethod === "ONLINE") {
      if (payhereEnabled) {
        await payWithPayhere();
      } else {
        setShowPayment(true);
      }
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
          <label className="block text-sm font-medium mb-2 text-gray-700">Delivery Location</label>
          <p className="text-xs text-gray-500 mb-2">
            We&apos;ll try to detect your location automatically — just confirm the pin below.
            You can also type your address instead.
          </p>
          <MapPicker
            onChange={(lat, lng) => setForm(prev => ({ ...prev, latitude: lat, longitude: lng }))}
            externalPosition={geocodedPosition}
            onAddressFound={(addressLine, city) =>
              setForm(prev => ({
                ...prev,
                addressLine: prev.addressLine.trim() ? prev.addressLine : addressLine,
                city: prev.city.trim() ? prev.city : city,
              }))
            }
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-1 text-gray-700">Address</label>
          <input required value={form.addressLine}
            onChange={e => { setForm({...form, addressLine: e.target.value, latitude: 0, longitude: 0}); setGeocodeStatus("idle"); setGeocodedPosition(null); }}
            placeholder="House no, street name"
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none" />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-1 text-gray-700">City</label>
            <input required value={form.city}
              onChange={e => { setForm({...form, city: e.target.value, latitude: 0, longitude: 0}); setGeocodeStatus("idle"); setGeocodedPosition(null); }}
              placeholder="e.g. Nawalapitiya"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1 text-gray-700">Postal Code</label>
            <input value={form.postalCode} onChange={e => setForm({...form, postalCode: e.target.value})}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none" />
          </div>
        </div>

        {/* Geocode status */}
        {geocodeStatus === "loading" && (
          <p className="text-xs text-gray-400">Looking up your address on the map...</p>
        )}
        {geocodeStatus === "found" && (
          <p className="text-xs text-emerald-600 font-medium">Location found — pin placed on map. You can drag it to adjust.</p>
        )}
        {geocodeStatus === "notfound" && (
          <p className="text-xs text-amber-600">Address not found automatically — please pin your location on the map above.</p>
        )}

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
            </label>
            <label className="flex items-center gap-3 p-3 border-2 rounded-lg cursor-pointer hover:bg-gray-50 transition has-[:checked]:border-emerald-500 has-[:checked]:bg-emerald-50">
              <input type="radio" name="payment" value="ONLINE" checked={form.paymentMethod === "ONLINE"}
                onChange={e => setForm({...form, paymentMethod: e.target.value})} className="w-5 h-5" />
              <div className="flex-1">
                <p className="font-medium text-gray-900">Card Payment{payhereEnabled ? " (PayHere)" : ""}</p>
                <p className="text-sm text-gray-600">
                  {payhereEnabled ? "Secure checkout via PayHere · sandbox test mode" : "Visa, Mastercard, American Express"}
                </p>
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
            <span className="truncate">{i.name}</span>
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