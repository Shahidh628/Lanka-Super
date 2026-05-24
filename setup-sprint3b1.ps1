$ErrorActionPreference = "Stop"

if (-not (Test-Path "package.json")) {
    Write-Host "ERROR: Run from inside smart-grocery folder!" -ForegroundColor Red
    exit
}

function Write-FileUtf8 {
    param([string]$Path, [string]$Content)
    $dir = Split-Path -Parent $Path
    if ($dir -and -not (Test-Path -LiteralPath $dir)) {
        [System.IO.Directory]::CreateDirectory($dir) | Out-Null
    }
    [System.IO.File]::WriteAllText($Path, $Content)
}

Write-Host "`n>>> Sprint 3 Part B1: Admin orders, partners, complaints" -ForegroundColor Cyan

$adminOrders = @'
import Link from "next/link";
import { prisma } from "@/lib/prisma";

const STATUS_COLORS: Record<string, string> = {
  PENDING: "bg-yellow-100 text-yellow-700",
  CONFIRMED: "bg-blue-100 text-blue-700",
  PREPARING: "bg-purple-100 text-purple-700",
  OUT_FOR_DELIVERY: "bg-orange-100 text-orange-700",
  DELIVERED: "bg-green-100 text-green-700",
  CANCELLED: "bg-red-100 text-red-700",
};

export default async function AdminOrdersPage() {
  const orders = await prisma.order.findMany({
    include: { customer: { include: { user: true } }, items: true, deliveryPartner: { include: { user: true } } },
    orderBy: { createdAt: "desc" },
  });

  return (
    <main className="max-w-7xl mx-auto px-6 py-8">
      <h2 className="text-3xl font-bold mb-6">Orders ({orders.length})</h2>
      <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-50 border-b">
            <tr className="text-left text-sm text-gray-600">
              <th className="px-4 py-3">Order #</th>
              <th className="px-4 py-3">Customer</th>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3">Items</th>
              <th className="px-4 py-3">Total</th>
              <th className="px-4 py-3">Payment</th>
              <th className="px-4 py-3">Partner</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Action</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((o) => (
              <tr key={o.id} className="border-b text-sm">
                <td className="px-4 py-3 font-mono text-xs">{o.orderNumber}</td>
                <td className="px-4 py-3">{o.customer.user.name}</td>
                <td className="px-4 py-3 text-gray-500 text-xs">{new Date(o.createdAt).toLocaleString()}</td>
                <td className="px-4 py-3">{o.items.length}</td>
                <td className="px-4 py-3 font-medium">Rs. {o.total.toFixed(2)}</td>
                <td className="px-4 py-3 text-xs">{o.paymentMethod}</td>
                <td className="px-4 py-3 text-xs">{o.deliveryPartner?.user.name ?? "-"}</td>
                <td className="px-4 py-3">
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${STATUS_COLORS[o.status] ?? "bg-gray-100"}`}>
                    {o.status}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <Link href={`/admin/orders/${o.id}`} className="text-emerald-700 hover:underline text-sm">Manage</Link>
                </td>
              </tr>
            ))}
            {orders.length === 0 && (
              <tr><td colSpan={9} className="px-4 py-8 text-center text-gray-500">No orders yet</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </main>
  );
}
'@
Write-FileUtf8 "$PWD\src\app\admin\orders\page.tsx" $adminOrders

$adminOrderDetail = @'
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import AdminOrderActions from "@/components/AdminOrderActions";

type Params = Promise<{ id: string }>;

export default async function AdminOrderDetail({ params }: { params: Params }) {
  const { id } = await params;
  const order = await prisma.order.findUnique({
    where: { id },
    include: {
      customer: { include: { user: true } },
      address: true,
      items: { include: { product: true } },
      deliveryPartner: { include: { user: true } },
    },
  });
  if (!order) notFound();

  const availablePartners = await prisma.deliveryPartner.findMany({
    where: { isAvailable: true },
    include: { user: true },
  });

  return (
    <main className="max-w-5xl mx-auto px-6 py-8">
      <Link href="/admin/orders" className="text-emerald-700 hover:underline mb-4 inline-block">← Back to orders</Link>
      <h2 className="text-3xl font-bold mb-2">Order #{order.orderNumber}</h2>
      <p className="text-gray-500 mb-6">{new Date(order.createdAt).toLocaleString()}</p>

      <div className="grid md:grid-cols-3 gap-6">
        <div className="md:col-span-2 space-y-4">
          <div className="bg-white p-6 rounded-2xl shadow-sm border">
            <h3 className="font-bold mb-3">Items</h3>
            <div className="space-y-2">
              {order.items.map((i) => (
                <div key={i.id} className="flex justify-between text-sm border-b pb-2 last:border-0">
                  <span>{i.product.name} × {i.quantity}</span>
                  <span>Rs. {(i.price * i.quantity).toFixed(2)}</span>
                </div>
              ))}
            </div>
            <div className="border-t mt-3 pt-3 text-sm space-y-1">
              <div className="flex justify-between"><span>Subtotal</span><span>Rs. {order.subtotal.toFixed(2)}</span></div>
              <div className="flex justify-between"><span>Delivery</span><span>Rs. {order.deliveryFee.toFixed(2)}</span></div>
              <div className="flex justify-between font-bold pt-1"><span>Total</span><span>Rs. {order.total.toFixed(2)}</span></div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-2xl shadow-sm border">
            <h3 className="font-bold mb-3">Delivery Address</h3>
            <p className="text-sm">{order.address.fullName} · {order.address.phone}</p>
            <p className="text-sm text-gray-600">{order.address.addressLine}, {order.address.city} {order.address.postalCode ?? ""}</p>
          </div>
        </div>

        <div className="space-y-4">
          <div className="bg-white p-6 rounded-2xl shadow-sm border">
            <h3 className="font-bold mb-3">Customer</h3>
            <p className="text-sm">{order.customer.user.name}</p>
            <p className="text-sm text-gray-600">{order.customer.user.email}</p>
            <p className="text-sm text-gray-600">{order.customer.user.phone ?? "-"}</p>
          </div>

          <AdminOrderActions
            orderId={order.id}
            currentStatus={order.status}
            currentPartnerId={order.deliveryPartnerId}
            partners={availablePartners.map((p) => ({ id: p.id, name: p.user.name }))}
            paymentMethod={order.paymentMethod}
            paymentStatus={order.paymentStatus}
          />
        </div>
      </div>
    </main>
  );
}
'@
Write-FileUtf8 "$PWD\src\app\admin\orders\[id]\page.tsx" $adminOrderDetail

$adminOrderActions = @'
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
'@
Write-FileUtf8 "$PWD\src\components\AdminOrderActions.tsx" $adminOrderActions

$adminOrderApi = @'
import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

type Params = Promise<{ id: string }>;

function generateOTP() {
  return Math.floor(1000 + Math.random() * 9000).toString();
}

export async function PATCH(req: Request, { params }: { params: Params }) {
  const session = await auth();
  if (!session || session.user.role !== "ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { id } = await params;
  const { status, deliveryPartnerId, paymentStatus } = await req.json();

  const data: { status: string; deliveryPartnerId: string | null; paymentStatus: string; otp?: string } = {
    status, deliveryPartnerId, paymentStatus,
  };
  const existing = await prisma.order.findUnique({ where: { id } });
  if (status === "OUT_FOR_DELIVERY" && !existing?.otp) {
    data.otp = generateOTP();
  }

  const updated = await prisma.order.update({ where: { id }, data });
  return NextResponse.json(updated);
}
'@
Write-FileUtf8 "$PWD\src\app\api\admin\orders\[id]\route.ts" $adminOrderApi

$adminPartners = @'
import Link from "next/link";
import { prisma } from "@/lib/prisma";

export default async function AdminPartnersPage() {
  const partners = await prisma.deliveryPartner.findMany({
    include: { user: true, _count: { select: { orders: true } } },
    orderBy: { createdAt: "desc" },
  });

  return (
    <main className="max-w-7xl mx-auto px-6 py-8">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-3xl font-bold">Delivery Partners ({partners.length})</h2>
        <Link href="/admin/partners/new" className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-medium">
          + Add Partner
        </Link>
      </div>
      <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-50 border-b">
            <tr className="text-left text-sm text-gray-600">
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Email</th>
              <th className="px-4 py-3">Phone</th>
              <th className="px-4 py-3">Vehicle</th>
              <th className="px-4 py-3">License</th>
              <th className="px-4 py-3">Available</th>
              <th className="px-4 py-3">Orders</th>
            </tr>
          </thead>
          <tbody>
            {partners.map((p) => (
              <tr key={p.id} className="border-b text-sm">
                <td className="px-4 py-3 font-medium">{p.user.name}</td>
                <td className="px-4 py-3 text-gray-600">{p.user.email}</td>
                <td className="px-4 py-3">{p.user.phone ?? "-"}</td>
                <td className="px-4 py-3">{p.vehicleType ?? "-"}</td>
                <td className="px-4 py-3 text-xs">{p.licenseNumber ?? "-"}</td>
                <td className="px-4 py-3">
                  <span className={`px-2 py-1 rounded-full text-xs ${p.isAvailable ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-600"}`}>
                    {p.isAvailable ? "Yes" : "No"}
                  </span>
                </td>
                <td className="px-4 py-3">{p._count.orders}</td>
              </tr>
            ))}
            {partners.length === 0 && (
              <tr><td colSpan={7} className="px-4 py-8 text-center text-gray-500">No delivery partners</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </main>
  );
}
'@
Write-FileUtf8 "$PWD\src\app\admin\partners\page.tsx" $adminPartners

$newPartner = @'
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
'@
Write-FileUtf8 "$PWD\src\app\admin\partners\new\page.tsx" $newPartner

$adminPartnersApi = @'
import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

export async function POST(req: Request) {
  const session = await auth();
  if (!session || session.user.role !== "ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { name, email, password, phone, vehicleType, licenseNumber } = await req.json();

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) return NextResponse.json({ error: "Email already exists" }, { status: 400 });

  const hashed = await bcrypt.hash(password, 10);
  const user = await prisma.user.create({
    data: {
      name, email, password: hashed, phone,
      role: "DELIVERY_PARTNER",
      deliveryPartner: { create: { vehicleType, licenseNumber } },
    },
  });
  return NextResponse.json({ id: user.id });
}
'@
Write-FileUtf8 "$PWD\src\app\api\admin\partners\route.ts" $adminPartnersApi

$adminComplaints = @'
import { prisma } from "@/lib/prisma";
import ComplaintReply from "@/components/ComplaintReply";

const ISSUE_LABELS: Record<string, string> = {
  DELIVERY_DELAY: "Delivery Delay",
  EXPIRED_PRODUCT: "Expired Product",
  WRONG_PRODUCT: "Wrong Product",
  MISSING_ITEM: "Missing Item",
  DAMAGED: "Damaged Product",
  PAYMENT: "Payment Issue",
};

export default async function AdminComplaintsPage() {
  const complaints = await prisma.complaint.findMany({
    include: { customer: { include: { user: true } }, order: true },
    orderBy: [{ status: "asc" }, { createdAt: "desc" }],
  });

  return (
    <main className="max-w-5xl mx-auto px-6 py-8">
      <h2 className="text-3xl font-bold mb-6">Customer Complaints ({complaints.length})</h2>
      {complaints.length === 0 ? (
        <div className="bg-white p-12 rounded-2xl shadow-sm border text-center text-gray-500">No complaints yet</div>
      ) : (
        <div className="space-y-4">
          {complaints.map((c) => (
            <div key={c.id} className="bg-white p-6 rounded-xl shadow-sm border">
              <div className="flex justify-between items-start mb-3">
                <div>
                  <p className="font-bold">{ISSUE_LABELS[c.issueType] ?? c.issueType}</p>
                  <p className="text-sm text-gray-500">
                    {c.customer.user.name} ({c.customer.user.email})
                    {c.order ? ` · Order #${c.order.orderNumber}` : ""}
                  </p>
                  <p className="text-xs text-gray-400 mt-1">{new Date(c.createdAt).toLocaleString()}</p>
                </div>
                <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                  c.status === "OPEN" ? "bg-orange-100 text-orange-700" :
                  c.status === "IN_PROGRESS" ? "bg-blue-100 text-blue-700" :
                  "bg-green-100 text-green-700"}`}>
                  {c.status.replace("_", " ")}
                </span>
              </div>
              <p className="text-sm bg-gray-50 p-3 rounded mb-3">{c.message}</p>
              {c.reply && (
                <div className="bg-emerald-50 p-3 rounded text-sm border-l-4 border-emerald-500 mb-3">
                  <p className="font-medium text-emerald-700 text-xs mb-1">Admin Reply:</p>
                  {c.reply}
                </div>
              )}
              <ComplaintReply complaintId={c.id} currentReply={c.reply} currentStatus={c.status} />
            </div>
          ))}
        </div>
      )}
    </main>
  );
}
'@
Write-FileUtf8 "$PWD\src\app\admin\complaints\page.tsx" $adminComplaints

$complaintReply = @'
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
'@
Write-FileUtf8 "$PWD\src\components\ComplaintReply.tsx" $complaintReply

$adminComplaintsApi = @'
import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

type Params = Promise<{ id: string }>;

export async function PATCH(req: Request, { params }: { params: Params }) {
  const session = await auth();
  if (!session || session.user.role !== "ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { id } = await params;
  const { reply, status } = await req.json();
  const updated = await prisma.complaint.update({ where: { id }, data: { reply, status } });
  return NextResponse.json(updated);
}
'@
Write-FileUtf8 "$PWD\src\app\api\admin\complaints\[id]\route.ts" $adminComplaintsApi

Write-Host "`n>>> Clearing cache..." -ForegroundColor Cyan
Remove-Item -Recurse -Force .next -ErrorAction SilentlyContinue

Write-Host "`n=========================================" -ForegroundColor Green
Write-Host "  SPRINT 3 PART B1 COMPLETE!" -ForegroundColor Green
Write-Host "=========================================" -ForegroundColor Green
Write-Host "`nRun: npm run dev" -ForegroundColor Yellow