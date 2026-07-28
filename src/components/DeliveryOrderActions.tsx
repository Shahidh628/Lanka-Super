"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function DeliveryOrderActions({ orderId, currentStatus, otp }: { orderId: string; currentStatus: string; otp: string | null }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [enteredOtp, setEnteredOtp] = useState("");
  const [error, setError] = useState("");

  async function setStatus(status: string, reason?: string) {
    setLoading(true); setError("");
    const res = await fetch(`/api/delivery/orders/${orderId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status, rejectionReason: reason }),
    });
    setLoading(false);
    if (!res.ok) { setError("Failed to update"); return; }
    router.refresh();
  }

  async function confirmDelivery() {
    setLoading(true); setError("");
    const res = await fetch(`/api/delivery/orders/${orderId}/verify-otp`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ otp: enteredOtp }),
    });
    setLoading(false);
    if (!res.ok) {
      const d = await res.json();
      setError(d.error ?? "Wrong OTP");
      return;
    }
    router.refresh();
  }

  return (
    <div className="space-y-4">
      <div className="bg-white p-6 rounded-2xl shadow-sm border">
        <h3 className="font-bold mb-3">Actions</h3>

        {/* Step 1: Newly assigned — partner must Accept or Reject */}
        {(currentStatus === "PENDING" || currentStatus === "CONFIRMED") && (
          <div className="space-y-3">
            <div className="p-3 bg-yellow-50 border border-yellow-300 rounded-lg text-sm text-yellow-800 font-medium">
              New order assigned to you — please accept or reject.
            </div>
            <button onClick={() => setStatus("PREPARING")} disabled={loading}
              className="w-full bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white py-2.5 rounded-lg text-sm font-bold">
              Accept Order
            </button>
            <button onClick={() => {
              const reason = prompt("Reason for rejection?");
              if (reason) setStatus("CANCELLED", reason);
            }} disabled={loading}
              className="w-full bg-white border border-red-500 text-red-600 hover:bg-red-50 py-2.5 rounded-lg text-sm font-medium">
              Reject Order
            </button>
            {error && <p className="text-red-600 text-sm">{error}</p>}
          </div>
        )}

        {/* Step 2: Accepted — ready to pick up and deliver */}
        {currentStatus === "PREPARING" && (
          <div className="space-y-3">
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-sm text-emerald-800 font-medium">
              Order accepted — pick up the items and start delivery when ready.
            </div>
            <button onClick={() => setStatus("OUT_FOR_DELIVERY")} disabled={loading}
              className="w-full bg-orange-600 hover:bg-orange-700 disabled:opacity-50 text-white py-2.5 rounded-lg text-sm font-bold">
              Start Delivery
            </button>
            <button onClick={() => {
              const reason = prompt("Reason for cancellation?");
              if (reason) setStatus("CANCELLED", reason);
            }} disabled={loading}
              className="w-full bg-white border border-red-500 text-red-600 hover:bg-red-50 py-2 rounded-lg text-sm font-medium">
              Cancel Order
            </button>
            {error && <p className="text-red-600 text-sm">{error}</p>}
          </div>
        )}

        {currentStatus === "OUT_FOR_DELIVERY" && (
          <div className="space-y-3">
            <p className="text-sm text-gray-600">
              Ask the customer for their 4-digit OTP at delivery.
            </p>
            <input
              type="text" maxLength={4} placeholder="Enter OTP"
              value={enteredOtp} onChange={(e) => setEnteredOtp(e.target.value)}
              className="w-full px-4 py-3 border-2 border-blue-500 rounded-lg text-2xl tracking-widest text-center font-mono focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            {error && <p className="text-red-600 text-sm">{error}</p>}
            <button onClick={confirmDelivery} disabled={loading || enteredOtp.length !== 4}
              className="w-full bg-green-600 hover:bg-green-700 disabled:opacity-50 text-white py-3 rounded-lg font-medium">
              {loading ? "Verifying..." : "Confirm Delivery"}
            </button>
            {otp && process.env.NODE_ENV !== "production" && (
              <p className="text-xs text-gray-400 text-center">(Dev: customer OTP is {otp})</p>
            )}
          </div>
        )}

        {currentStatus === "DELIVERED" && (
          <div className="p-4 bg-green-50 border border-green-200 rounded-lg text-center">
            <p className="text-green-700 font-bold">Delivered</p>
          </div>
        )}

        {currentStatus === "CANCELLED" && (
          <div className="p-4 bg-red-50 border border-red-200 rounded-lg text-center">
            <p className="text-red-700 font-bold">Cancelled</p>
          </div>
        )}
      </div>
    </div>
  );
}