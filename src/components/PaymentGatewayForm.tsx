"use client";
import { useState } from "react";

type Props = {
  total: number;
  onSubmit: (cardData: { brand: string; last4: string }) => Promise<void>;
  onCancel: () => void;
};

export default function PaymentGatewayForm({ total, onSubmit, onCancel }: Props) {
  const [card, setCard] = useState({ number: "", name: "", expiry: "", cvv: "" });
  const [processing, setProcessing] = useState(false);
  const [stage, setStage] = useState<"form" | "processing" | "success" | "failed">("form");
  const [error, setError] = useState("");

  function detectBrand(num: string) {
    const n = num.replace(/\s/g, "");
    if (n.startsWith("4")) return "VISA";
    if (n.startsWith("5") || n.startsWith("2")) return "MASTERCARD";
    if (n.startsWith("34") || n.startsWith("37")) return "AMEX";
    return "CARD";
  }

  function formatCardNumber(v: string) {
    return v.replace(/\s/g, "").replace(/(\d{4})/g, "$1 ").trim().slice(0, 19);
  }

  function formatExpiry(v: string) {
    const n = v.replace(/\D/g, "");
    if (n.length >= 3) return `${n.slice(0, 2)}/${n.slice(2, 4)}`;
    return n;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    const cardNum = card.number.replace(/\s/g, "");
    if (cardNum.length < 13 || cardNum.length > 19) { setError("Invalid card number"); return; }
    if (card.name.trim().length < 2) { setError("Enter cardholder name"); return; }
    if (!card.expiry.match(/^\d{2}\/\d{2}$/)) { setError("Expiry must be MM/YY"); return; }
    if (!card.cvv.match(/^\d{3,4}$/)) { setError("CVV must be 3 or 4 digits"); return; }

    setProcessing(true);
    setStage("processing");

    // Simulate processing delay
    await new Promise(r => setTimeout(r, 2200));

    // Simulate 90% success rate (test cards starting with 4242 always succeed)
    const isTestSuccess = cardNum.startsWith("4242");
    const isRandomSuccess = Math.random() < 0.9;
    const success = isTestSuccess || isRandomSuccess;

    if (success) {
      setStage("success");
      await new Promise(r => setTimeout(r, 800));
      const brand = detectBrand(cardNum);
      const last4 = cardNum.slice(-4);
      await onSubmit({ brand, last4 });
    } else {
      setStage("failed");
      setProcessing(false);
      setError("Payment declined by bank. Please try a different card or use Cash on Delivery.");
    }
  }

  if (stage === "processing") {
    return (
      <div className="bg-white p-8 rounded-2xl shadow-xl border-2 border-emerald-200 text-center max-w-md mx-auto">
        <div className="w-16 h-16 border-4 border-emerald-200 border-t-emerald-600 rounded-full animate-spin mx-auto mb-4"></div>
        <h3 className="text-xl font-bold mb-2">Processing Payment</h3>
        <p className="text-sm text-gray-500">Please don&apos;t close this window...</p>
        <p className="text-xs text-gray-400 mt-4">Charging Rs. {total.toFixed(2)} to **** {card.number.slice(-4)}</p>
      </div>
    );
  }

  if (stage === "success") {
    return (
      <div className="bg-white p-8 rounded-2xl shadow-xl border-2 border-green-300 text-center max-w-md mx-auto">
        <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <svg className="w-10 h-10 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7"/>
          </svg>
        </div>
        <h3 className="text-xl font-bold text-green-700 mb-1">Payment Successful!</h3>
        <p className="text-sm text-gray-600">Creating your order...</p>
      </div>
    );
  }

  return (
    <div className="bg-white p-6 rounded-2xl shadow-xl border-2 border-emerald-200 max-w-md mx-auto">
      <div className="flex justify-between items-start mb-4">
        <div>
          <h3 className="font-bold text-lg">Card Payment</h3>
          <p className="text-xs text-gray-500">Secure payment Â· Test environment</p>
        </div>
        <div className="flex gap-1">
          <CardBadge name="VISA" color="bg-blue-600" />
          <CardBadge name="MC" color="bg-red-600" />
        </div>
      </div>

      <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-3 mb-4 text-center">
        <p className="text-xs text-emerald-700 uppercase tracking-wide">Amount to Pay</p>
        <p className="text-2xl font-bold text-emerald-800">Rs. {total.toFixed(2)}</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3">
        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">CARD NUMBER</label>
          <input required value={card.number}
            onChange={(e) => setCard({ ...card, number: formatCardNumber(e.target.value) })}
            placeholder="4242 4242 4242 4242"
            className="w-full px-4 py-2 border-2 rounded-lg font-mono tracking-wider focus:border-emerald-500 focus:outline-none" />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">CARDHOLDER NAME</label>
          <input required value={card.name}
            onChange={(e) => setCard({ ...card, name: e.target.value.toUpperCase() })}
            placeholder="JOHN DOE"
            className="w-full px-4 py-2 border-2 rounded-lg uppercase focus:border-emerald-500 focus:outline-none" />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">EXPIRY (MM/YY)</label>
            <input required value={card.expiry}
              onChange={(e) => setCard({ ...card, expiry: formatExpiry(e.target.value) })}
              placeholder="12/26" maxLength={5}
              className="w-full px-4 py-2 border-2 rounded-lg font-mono focus:border-emerald-500 focus:outline-none" />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">CVV</label>
            <input required type="password" value={card.cvv}
              onChange={(e) => setCard({ ...card, cvv: e.target.value.replace(/\D/g, "").slice(0, 4) })}
              placeholder="â€¢â€¢â€¢"
              className="w-full px-4 py-2 border-2 rounded-lg font-mono focus:border-emerald-500 focus:outline-none" />
          </div>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-sm text-red-700">{error}</div>
        )}

        <div className="bg-gray-50 rounded-lg p-3 text-xs text-gray-600">
          <p className="font-semibold mb-1">ðŸ”’ Test Mode</p>
          <p>Use card <code className="bg-white px-1 rounded">4242 4242 4242 4242</code> for guaranteed success. Any other card has a 90% success rate (simulated).</p>
        </div>

        <div className="flex gap-2 pt-2">
          <button type="button" onClick={onCancel} disabled={processing}
            className="flex-1 border-2 border-gray-300 py-2.5 rounded-lg font-medium hover:bg-gray-50 disabled:opacity-50">
            Cancel
          </button>
          <button type="submit" disabled={processing}
            className="flex-1 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white py-2.5 rounded-lg font-bold">
            Pay Rs. {total.toFixed(2)}
          </button>
        </div>
      </form>
    </div>
  );
}

function CardBadge({ name, color }: { name: string; color: string }) {
  return <span className={`${color} text-white text-xs font-bold px-2 py-1 rounded`}>{name}</span>;
}