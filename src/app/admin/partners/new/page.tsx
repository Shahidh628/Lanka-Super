"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function NewPartnerPage() {
  const router = useRouter();
  const [form, setForm] = useState({ name: "", email: "", password: "", phone: "", vehicleType: "Motorbike", licenseNumber: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true); setError("");
    const res = await fetch("/api/admin/partners", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    setLoading(false);
    if (!res.ok) {
      const d = await res.json();
      setError(d.error ?? "Failed");
      return;
    }
    router.push("/admin/partners");
    router.refresh();
  }

  return (
    <main className="max-w-2xl mx-auto px-6 py-8">
      <h2 className="text-3xl font-bold mb-6">Add Delivery Partner</h2>
      <form onSubmit={submit} className="bg-white p-6 rounded-2xl shadow-sm border space-y-4">
        <div>
          <label className="block text-sm font-medium mb-1">Full Name</label>
          <input required value={form.name} onChange={e => setForm({...form, name: e.target.value})}
            className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none" />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Email</label>
          <input required type="email" value={form.email} onChange={e => setForm({...form, email: e.target.value})}
            className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none" />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Initial Password</label>
          <input required type="text" minLength={6} value={form.password} onChange={e => setForm({...form, password: e.target.value})}
            className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none" />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Phone</label>
          <input type="tel" value={form.phone} onChange={e => setForm({...form, phone: e.target.value})}
            className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none" />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-sm font-medium mb-1">Vehicle Type</label>
            <select value={form.vehicleType} onChange={e => setForm({...form, vehicleType: e.target.value})}
              className="w-full px-4 py-2 border rounded-lg">
              <option>Motorbike</option><option>Bicycle</option><option>Three Wheeler</option><option>Van</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">License Number</label>
            <input value={form.licenseNumber} onChange={e => setForm({...form, licenseNumber: e.target.value})}
              className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none" />
          </div>
        </div>
        {error && <p className="text-red-600 text-sm">{error}</p>}
        <button type="submit" disabled={loading}
          className="w-full bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white py-3 rounded-lg font-medium">
          {loading ? "Creating..." : "Create Partner"}
        </button>
      </form>
    </main>
  );
}