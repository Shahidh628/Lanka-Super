"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";

const STATUS_FLOW = ["PENDING", "CONFIRMED", "PREPARING", "OUT_FOR_DELIVERY", "DELIVERED"];

export default function ScanConfirmClient({ orderId, currentStatus }: { orderId: string; currentStatus: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ message: string; status: string; needsOtp?: boolean } | null>(null);

  const currentIndex = STATUS_FLOW.indexOf(currentStatus);
  const nextStatus = STATUS_FLOW[currentIndex + 1];
  const isFinalState = currentStatus === "DELIVERED" || currentStatus === "CANCELLED";
  const isOutForDelivery = currentStatus === "OUT_FOR_DELIVERY";

  async function confirm() {
    setLoading(true);
    try {
      const res = await fetch(`/api/scan/${orderId}`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Could not update order");
        setResult(data);
        return;
      }
      toast.success(data.message);
      setResult(data);
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  if (isFinalState) {
    return <p className="text-sm text-gray-500">No further action needed for this order.</p>;
  }

  if (result?.status) {
    return (
      <div className="space-y-2">
        <p className="text-sm font-medium text-emerald-700">{result.message}</p>
        {!result.needsOtp && result.status !== "DELIVERED" && (
          <p className="text-xs text-gray-500">Scan again to advance to the next stage.</p>
        )}
      </div>
    );
  }

  if (isOutForDelivery) {
    return (
      <div className="space-y-2">
        <p className="text-sm text-amber-700">
          This order is already out for delivery. Ask the customer for their OTP to mark it delivered.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <p className="text-sm text-gray-600">
        Confirm to advance this order to <span className="font-semibold">{nextStatus?.replace(/_/g, " ")}</span>.
      </p>
      <button
        onClick={confirm}
        disabled={loading}
        className="w-full bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white py-3 rounded-lg font-medium"
      >
        {loading ? "Updating..." : `Confirm -> ${nextStatus?.replace(/_/g, " ")}`}
      </button>
    </div>
  );
}
