"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function ComplaintReply({ complaintId, currentReply, currentStatus }: { complaintId: string; currentReply: string | null; currentStatus: string }) {
  const router = useRouter();
  const [reply, setReply] = useState(currentReply ?? "");
  const [status, setStatus] = useState(currentStatus);
  const [loading, setLoading] = useState(false);

  async function save() {
    setLoading(true);
    await fetch(`/api/admin/complaints/${complaintId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reply, status }),
    });
    setLoading(false);
    router.refresh();
  }

  return (
    <div className="flex gap-2 items-start">
      <textarea value={reply} onChange={(e) => setReply(e.target.value)} placeholder="Type your reply..." rows={2}
        className="flex-1 px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none" />
      <select value={status} onChange={(e) => setStatus(e.target.value)} className="px-3 py-2 border rounded-lg text-sm">
        <option value="OPEN">Open</option>
        <option value="IN_PROGRESS">In Progress</option>
        <option value="RESOLVED">Resolved</option>
      </select>
      <button onClick={save} disabled={loading} className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-lg text-sm font-medium">
        {loading ? "..." : "Save"}
      </button>
    </div>
  );
}