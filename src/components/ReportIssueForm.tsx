"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

const ISSUES = [
  { value: "DELIVERY_DELAY", label: "Delivery delay" },
  { value: "EXPIRED_PRODUCT", label: "Expired product" },
  { value: "WRONG_PRODUCT", label: "Wrong product delivered" },
  { value: "MISSING_ITEM", label: "Missing item" },
  { value: "DAMAGED", label: "Damaged product" },
  { value: "PAYMENT", label: "Payment issue" },
];

export default function ReportIssueForm({ orderId }: { orderId: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [issueType, setIssueType] = useState("DELIVERY_DELAY");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    await fetch("/api/complaints", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderId, issueType, message }),
    });
    setLoading(false); setSent(true); setMessage("");
    setTimeout(() => { setSent(false); setOpen(false); router.refresh(); }, 1500);
  }

  if (!open) {
    return (
      <button onClick={() => setOpen(true)} className="w-full bg-white border border-red-300 text-red-700 hover:bg-red-50 py-3 rounded-xl text-sm font-medium">
        Report an Issue
      </button>
    );
  }

  return (
    <form onSubmit={submit} className="bg-white p-5 rounded-2xl shadow-sm border space-y-3">
      <h3 className="font-bold text-sm">Report an Issue</h3>
      <select value={issueType} onChange={(e) => setIssueType(e.target.value)} className="w-full px-3 py-2 border rounded-lg text-sm">
        {ISSUES.map((i) => <option key={i.value} value={i.value}>{i.label}</option>)}
      </select>
      <textarea value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Describe the issue..." rows={3} required
        className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none" />
      {sent && <p className="text-green-600 text-sm">âœ“ Reported. Admin will respond soon.</p>}
      <div className="flex gap-2">
        <button type="button" onClick={() => setOpen(false)} className="flex-1 border py-2 rounded-lg text-sm">Cancel</button>
        <button type="submit" disabled={loading} className="flex-1 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white py-2 rounded-lg text-sm font-medium">
          {loading ? "Sending..." : "Submit"}
        </button>
      </div>
    </form>
  );
}