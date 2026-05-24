"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

type Props = {
  orderId: string;
  currentStatus: string;
  currentPartnerId: string | null;
  partners: { id: string; name: string }[];
  paymentMethod: string;
  paymentStatus: string;
};

const STATUSES = ["PENDING", "CONFIRMED", "PREPARING", "OUT_FOR_DELIVERY", "DELIVERED", "CANCELLED"];

export default function AdminOrderActions({ orderId, currentStatus, currentPartnerId, partners, paymentMethod, paymentStatus }: Props) {
  const router = useRouter();
  const [status, setStatus] = useState(currentStatus);
  const [partnerId, setPartnerId] = useState(currentPartnerId ?? "");
  const [paid, setPaid] = useState(paymentStatus === "PAID");
  const [loading, setLoading] = useState(false);

  async function save() {
    setLoading(true);
    await fetch(`/api/admin/orders/${orderId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        status,
        deliveryPartnerId: partnerId || null,
        paymentStatus: paid ? "PAID" : "PENDING",
      }),
    });
    setLoading(false);
    router.refresh();
    alert("Order updated!");
  }

  return (
    <div className="bg-white p-6 rounded-2xl shadow-sm border space-y-4">
      <h3 className="font-bold">Manage Order</h3>

      <div>
        <label className="block text-sm font-medium mb-1">Order Status</label>
        <select value={status} onChange={(e) => setStatus(e.target.value)} className="w-full px-3 py-2 border rounded-lg text-sm">
          {STATUSES.map((s) => <option key={s} value={s}>{s.replace(/_/g, " ")}</option>)}
        </select>
      </div>

      <div>
        <label className="block text-sm font-medium mb-1">Assign Delivery Partner</label>
        <select value={partnerId} onChange={(e) => setPartnerId(e.target.value)} className="w-full px-3 py-2 border rounded-lg text-sm">
          <option value="">Unassigned</option>
          {partners.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
      </div>

      {paymentMethod === "COD" && (
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={paid} onChange={(e) => setPaid(e.target.checked)} />
          Mark as Paid (COD received)
        </label>
      )}

      <button onClick={save} disabled={loading}
        className="w-full bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white py-2 rounded-lg font-medium">
        {loading ? "Saving..." : "Save Changes"}
      </button>
    </div>
  );
}