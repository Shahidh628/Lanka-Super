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

Write-Host "`n>>> Sprint 3 Part B2: Delivery dashboard + customer order + OTP + chat + complaints" -ForegroundColor Cyan

# ===== Delivery layout =====
$deliveryLayout = @'
import Link from "next/link";
import { auth, signOut } from "@/auth";

export default async function DeliveryLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-blue-700 text-white">
        <div className="max-w-6xl mx-auto px-6 py-3 flex justify-between items-center">
          <div className="flex items-center gap-6">
            <Link href="/delivery" className="text-xl font-bold">Delivery Partner</Link>
            <Link href="/delivery" className="text-sm hover:text-blue-100">My Orders</Link>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-sm">{session?.user.name}</span>
            <form action={async () => { "use server"; await signOut({ redirectTo: "/login" }); }}>
              <button className="text-sm hover:underline">Sign out</button>
            </form>
          </div>
        </div>
      </nav>
      {children}
    </div>
  );
}
'@
Write-FileUtf8 "$PWD\src\app\delivery\layout.tsx" $deliveryLayout

# ===== Delivery dashboard =====
$deliveryDash = @'
import Link from "next/link";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";

const STATUS_COLORS: Record<string, string> = {
  PENDING: "bg-yellow-100 text-yellow-700",
  CONFIRMED: "bg-blue-100 text-blue-700",
  PREPARING: "bg-purple-100 text-purple-700",
  OUT_FOR_DELIVERY: "bg-orange-100 text-orange-700",
  DELIVERED: "bg-green-100 text-green-700",
  CANCELLED: "bg-red-100 text-red-700",
};

export default async function DeliveryDashboard() {
  const session = await auth();
  if (!session) redirect("/login");

  const partner = await prisma.deliveryPartner.findUnique({ where: { userId: session.user.id } });
  if (!partner) return <div className="p-8">Partner profile not found</div>;

  const orders = await prisma.order.findMany({
    where: { deliveryPartnerId: partner.id, status: { notIn: ["DELIVERED", "CANCELLED"] } },
    include: { address: true, customer: { include: { user: true } }, items: true },
    orderBy: { createdAt: "desc" },
  });

  const history = await prisma.order.findMany({
    where: { deliveryPartnerId: partner.id, status: { in: ["DELIVERED", "CANCELLED"] } },
    orderBy: { updatedAt: "desc" },
    take: 5,
  });

  return (
    <main className="max-w-6xl mx-auto px-6 py-8">
      <h2 className="text-3xl font-bold mb-2">Welcome, {session.user.name}</h2>
      <p className="text-gray-600 mb-6">You have {orders.length} active order(s)</p>

      <h3 className="text-xl font-bold mb-4">Active Orders</h3>
      {orders.length === 0 ? (
        <div className="bg-white p-12 rounded-2xl shadow-sm border text-center text-gray-500">
          No assigned orders right now. Check back later.
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((o) => (
            <Link key={o.id} href={`/delivery/orders/${o.id}`} className="block bg-white p-6 rounded-xl shadow-sm border hover:shadow-md transition">
              <div className="flex justify-between items-start mb-3">
                <div>
                  <p className="font-bold">Order #{o.orderNumber}</p>
                  <p className="text-sm text-gray-500">{o.customer.user.name} · {o.address.phone}</p>
                  <p className="text-sm text-gray-600 mt-1">{o.address.addressLine}, {o.address.city}</p>
                </div>
                <span className={`px-3 py-1 rounded-full text-xs font-medium ${STATUS_COLORS[o.status] ?? "bg-gray-100"}`}>
                  {o.status.replace(/_/g, " ")}
                </span>
              </div>
              <div className="flex justify-between items-center text-sm pt-3 border-t">
                <span className="text-gray-500">{o.items.length} items · {o.paymentMethod}</span>
                <span className="font-bold">Rs. {o.total.toFixed(2)}</span>
              </div>
            </Link>
          ))}
        </div>
      )}

      {history.length > 0 && (
        <>
          <h3 className="text-xl font-bold mb-4 mt-10">Recent History</h3>
          <div className="space-y-2">
            {history.map((o) => (
              <div key={o.id} className="bg-white p-3 rounded-lg border flex justify-between text-sm">
                <span>#{o.orderNumber}</span>
                <span className={`px-2 py-0.5 rounded-full text-xs ${STATUS_COLORS[o.status]}`}>{o.status}</span>
              </div>
            ))}
          </div>
        </>
      )}
    </main>
  );
}
'@
Write-FileUtf8 "$PWD\src\app\delivery\page.tsx" $deliveryDash

# ===== Delivery order detail =====
$deliveryOrder = @'
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import DeliveryOrderActions from "@/components/DeliveryOrderActions";
import OrderChat from "@/components/OrderChat";

type Params = Promise<{ id: string }>;

export default async function DeliveryOrderPage({ params }: { params: Params }) {
  const { id } = await params;
  const session = await auth();
  if (!session) redirect("/login");

  const order = await prisma.order.findUnique({
    where: { id },
    include: {
      customer: { include: { user: true } },
      address: true,
      items: { include: { product: true } },
    },
  });
  if (!order) notFound();

  const partner = await prisma.deliveryPartner.findUnique({ where: { userId: session.user.id } });
  if (!partner || order.deliveryPartnerId !== partner.id) {
    return <div className="p-8 text-red-600">This order is not assigned to you.</div>;
  }

  return (
    <main className="max-w-5xl mx-auto px-6 py-8">
      <Link href="/delivery" className="text-blue-700 hover:underline mb-4 inline-block">← Back to my orders</Link>
      <h2 className="text-3xl font-bold mb-2">Order #{order.orderNumber}</h2>
      <p className="text-gray-500 mb-6">Status: {order.status.replace(/_/g, " ")}</p>

      <div className="grid md:grid-cols-3 gap-6">
        <div className="md:col-span-2 space-y-4">
          <div className="bg-white p-6 rounded-2xl shadow-sm border">
            <h3 className="font-bold mb-3">Delivery Address</h3>
            <p className="font-medium">{order.address.fullName}</p>
            <p className="text-sm text-gray-600">{order.address.phone}</p>
            <p className="text-sm mt-2">{order.address.addressLine}</p>
            <p className="text-sm">{order.address.city} {order.address.postalCode ?? ""}</p>
          </div>

          <div className="bg-white p-6 rounded-2xl shadow-sm border">
            <h3 className="font-bold mb-3">Items to Deliver</h3>
            <div className="space-y-2">
              {order.items.map((i) => (
                <div key={i.id} className="flex justify-between text-sm border-b pb-2 last:border-0">
                  <span>{i.product.name} × {i.quantity}</span>
                  <span>Rs. {(i.price * i.quantity).toFixed(2)}</span>
                </div>
              ))}
            </div>
            <div className="border-t mt-3 pt-3 font-bold flex justify-between">
              <span>Total</span><span>Rs. {order.total.toFixed(2)}</span>
            </div>
            <p className="text-xs text-gray-500 mt-2">Payment: {order.paymentMethod} ({order.paymentStatus})</p>
          </div>

          <OrderChat orderId={order.id} sender="PARTNER" />
        </div>

        <DeliveryOrderActions orderId={order.id} currentStatus={order.status} otp={order.otp} />
      </div>
    </main>
  );
}
'@
Write-FileUtf8 "$PWD\src\app\delivery\orders\[id]\page.tsx" $deliveryOrder

# ===== Delivery actions (client) =====
$deliveryActions = @'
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

        {currentStatus === "PENDING" || currentStatus === "CONFIRMED" || currentStatus === "PREPARING" ? (
          <div className="space-y-2">
            <button onClick={() => setStatus("OUT_FOR_DELIVERY")} disabled={loading}
              className="w-full bg-orange-600 hover:bg-orange-700 disabled:opacity-50 text-white py-2 rounded-lg text-sm font-medium">
              Accept &amp; Start Delivery
            </button>
            <button onClick={() => {
              const reason = prompt("Reason for rejection?");
              if (reason) setStatus("CANCELLED", reason);
            }} disabled={loading}
              className="w-full bg-white border border-red-600 text-red-600 hover:bg-red-50 py-2 rounded-lg text-sm font-medium">
              Reject Order
            </button>
          </div>
        ) : null}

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
            <p className="text-green-700 font-bold">✓ Delivered</p>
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
'@
Write-FileUtf8 "$PWD\src\components\DeliveryOrderActions.tsx" $deliveryActions

# ===== Delivery API =====
$deliveryOrderApi = @'
import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

type Params = Promise<{ id: string }>;

function generateOTP() {
  return Math.floor(1000 + Math.random() * 9000).toString();
}

export async function PATCH(req: Request, { params }: { params: Params }) {
  const session = await auth();
  if (!session || session.user.role !== "DELIVERY_PARTNER") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { id } = await params;
  const { status, rejectionReason } = await req.json();

  const partner = await prisma.deliveryPartner.findUnique({ where: { userId: session.user.id } });
  if (!partner) return NextResponse.json({ error: "Not a partner" }, { status: 403 });

  const order = await prisma.order.findUnique({ where: { id } });
  if (!order || order.deliveryPartnerId !== partner.id) return NextResponse.json({ error: "Not your order" }, { status: 403 });

  const data: { status: string; otp?: string; rejectionReason?: string } = { status };
  if (status === "OUT_FOR_DELIVERY" && !order.otp) data.otp = generateOTP();
  if (rejectionReason) data.rejectionReason = rejectionReason;

  await prisma.order.update({ where: { id }, data });
  return NextResponse.json({ success: true });
}
'@
Write-FileUtf8 "$PWD\src\app\api\delivery\orders\[id]\route.ts" $deliveryOrderApi

# ===== OTP verification API =====
$otpApi = @'
import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

type Params = Promise<{ id: string }>;

export async function POST(req: Request, { params }: { params: Params }) {
  const session = await auth();
  if (!session || session.user.role !== "DELIVERY_PARTNER") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { id } = await params;
  const { otp } = await req.json();

  const partner = await prisma.deliveryPartner.findUnique({ where: { userId: session.user.id } });
  if (!partner) return NextResponse.json({ error: "Not a partner" }, { status: 403 });

  const order = await prisma.order.findUnique({ where: { id } });
  if (!order || order.deliveryPartnerId !== partner.id) return NextResponse.json({ error: "Not your order" }, { status: 403 });

  if (order.otp !== otp) return NextResponse.json({ error: "Incorrect OTP" }, { status: 400 });

  await prisma.order.update({
    where: { id },
    data: { status: "DELIVERED", paymentStatus: order.paymentMethod === "COD" ? "PAID" : order.paymentStatus },
  });
  return NextResponse.json({ success: true });
}
'@
Write-FileUtf8 "$PWD\src\app\api\delivery\orders\[id]\verify-otp\route.ts" $otpApi

# ===== Chat component (shared customer/partner) =====
$orderChat = @'
"use client";
import { useEffect, useRef, useState } from "react";

type Msg = { id: string; sender: string; message: string; createdAt: string };

export default function OrderChat({ orderId, sender }: { orderId: string; sender: "CUSTOMER" | "PARTNER" }) {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  async function load() {
    const res = await fetch(`/api/orders/${orderId}/chat`);
    if (res.ok) {
      const data = await res.json();
      setMessages(data.messages);
    }
  }

  useEffect(() => {
    load();
    const interval = setInterval(load, 3000);
    return () => clearInterval(interval);
  }, [orderId]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
  }, [messages]);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (!text.trim()) return;
    setLoading(true);
    await fetch(`/api/orders/${orderId}/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: text, sender }),
    });
    setText("");
    setLoading(false);
    load();
  }

  return (
    <div className="bg-white rounded-2xl shadow-sm border overflow-hidden">
      <div className="px-6 py-3 border-b bg-gray-50">
        <h3 className="font-bold">Chat</h3>
      </div>
      <div ref={scrollRef} className="h-64 overflow-y-auto p-4 space-y-2 bg-gray-50">
        {messages.length === 0 && <p className="text-sm text-gray-400 text-center mt-12">No messages yet. Say hi!</p>}
        {messages.map((m) => (
          <div key={m.id} className={`flex ${m.sender === sender ? "justify-end" : "justify-start"}`}>
            <div className={`max-w-[75%] px-3 py-2 rounded-2xl text-sm ${
              m.sender === sender ? "bg-emerald-600 text-white" : "bg-white border"
            }`}>
              {m.message}
              <p className={`text-xs mt-1 ${m.sender === sender ? "text-emerald-100" : "text-gray-400"}`}>
                {new Date(m.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
              </p>
            </div>
          </div>
        ))}
      </div>
      <form onSubmit={send} className="border-t flex">
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Type a message..."
          className="flex-1 px-4 py-3 focus:outline-none text-sm" />
        <button type="submit" disabled={loading || !text.trim()} className="px-6 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-medium">
          Send
        </button>
      </form>
    </div>
  );
}
'@
Write-FileUtf8 "$PWD\src\components\OrderChat.tsx" $orderChat

# ===== Chat API =====
$chatApi = @'
import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

type Params = Promise<{ id: string }>;

export async function GET(_req: Request, { params }: { params: Params }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  const messages = await prisma.chatMessage.findMany({
    where: { orderId: id },
    orderBy: { createdAt: "asc" },
  });
  return NextResponse.json({ messages });
}

export async function POST(req: Request, { params }: { params: Params }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  const { message, sender } = await req.json();
  if (!message?.trim()) return NextResponse.json({ error: "Empty" }, { status: 400 });

  const data: { orderId: string; sender: string; message: string; customerId?: string; deliveryPartnerId?: string } = {
    orderId: id, sender, message,
  };
  if (sender === "CUSTOMER") {
    const c = await prisma.customer.findUnique({ where: { userId: session.user.id } });
    if (c) data.customerId = c.id;
  } else if (sender === "PARTNER") {
    const p = await prisma.deliveryPartner.findUnique({ where: { userId: session.user.id } });
    if (p) data.deliveryPartnerId = p.id;
  }
  const msg = await prisma.chatMessage.create({ data });
  return NextResponse.json(msg);
}
'@
Write-FileUtf8 "$PWD\src\app\api\orders\[id]\chat\route.ts" $chatApi

# ===== Customer order detail page =====
$customerOrderDetail = @'
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import OrderChat from "@/components/OrderChat";
import ReportIssueForm from "@/components/ReportIssueForm";

type Params = Promise<{ id: string }>;

const STATUS_STEPS = ["PENDING", "CONFIRMED", "PREPARING", "OUT_FOR_DELIVERY", "DELIVERED"];

export default async function CustomerOrderPage({ params }: { params: Params }) {
  const { id } = await params;
  const session = await auth();
  if (!session) redirect("/login");

  const order = await prisma.order.findUnique({
    where: { id },
    include: {
      address: true,
      items: { include: { product: true } },
      deliveryPartner: { include: { user: true } },
      customer: true,
    },
  });
  if (!order) notFound();

  const customer = await prisma.customer.findUnique({ where: { userId: session.user.id } });
  if (!customer || order.customerId !== customer.id) {
    return <div className="p-8 text-red-600">This is not your order.</div>;
  }

  const currentStep = STATUS_STEPS.indexOf(order.status);

  return (
    <main className="max-w-4xl mx-auto px-6 py-8">
      <Link href="/customer/orders" className="text-emerald-700 hover:underline mb-4 inline-block">← Back to orders</Link>
      <h2 className="text-3xl font-bold mb-2">Order #{order.orderNumber}</h2>
      <p className="text-gray-500 mb-6">{new Date(order.createdAt).toLocaleString()}</p>

      {/* Status timeline */}
      {order.status !== "CANCELLED" && (
        <div className="bg-white p-6 rounded-2xl shadow-sm border mb-6">
          <div className="flex justify-between items-center">
            {STATUS_STEPS.map((s, i) => (
              <div key={s} className="flex-1 flex flex-col items-center text-center">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold ${
                  i <= currentStep ? "bg-emerald-600 text-white" : "bg-gray-200 text-gray-400"
                }`}>{i + 1}</div>
                <p className={`text-xs mt-1 ${i <= currentStep ? "text-emerald-700 font-medium" : "text-gray-400"}`}>
                  {s.replace(/_/g, " ")}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* OTP for customer when out for delivery */}
      {order.status === "OUT_FOR_DELIVERY" && order.otp && (
        <div className="bg-orange-50 border-2 border-orange-300 p-6 rounded-2xl mb-6 text-center">
          <p className="text-sm text-orange-800 mb-2">Your delivery OTP — give this to the rider on arrival:</p>
          <p className="text-5xl font-bold tracking-widest font-mono text-orange-900">{order.otp}</p>
        </div>
      )}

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

          {order.deliveryPartner && (
            <OrderChat orderId={order.id} sender="CUSTOMER" />
          )}
        </div>

        <div className="space-y-4">
          {order.deliveryPartner ? (
            <div className="bg-white p-6 rounded-2xl shadow-sm border">
              <h3 className="font-bold mb-2">Delivery Partner</h3>
              <p className="font-medium">{order.deliveryPartner.user.name}</p>
              <p className="text-sm text-gray-600">{order.deliveryPartner.user.phone ?? "-"}</p>
              <p className="text-xs text-gray-500 mt-2">{order.deliveryPartner.vehicleType}</p>
            </div>
          ) : (
            <div className="bg-yellow-50 p-4 rounded-xl text-sm text-yellow-800">
              Delivery partner not yet assigned
            </div>
          )}

          <div className="bg-white p-6 rounded-2xl shadow-sm border">
            <h3 className="font-bold mb-2">Delivery Address</h3>
            <p className="text-sm">{order.address.fullName}</p>
            <p className="text-sm text-gray-600">{order.address.phone}</p>
            <p className="text-sm text-gray-600">{order.address.addressLine}, {order.address.city}</p>
          </div>

          <ReportIssueForm orderId={order.id} />
        </div>
      </div>
    </main>
  );
}
'@
Write-FileUtf8 "$PWD\src\app\customer\orders\[id]\page.tsx" $customerOrderDetail

# ===== Update customer orders list to link to detail =====
$customerOrdersList = @'
import Link from "next/link";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";

const STATUS_COLORS: Record<string, string> = {
  PENDING: "bg-yellow-100 text-yellow-700",
  CONFIRMED: "bg-blue-100 text-blue-700",
  PREPARING: "bg-purple-100 text-purple-700",
  OUT_FOR_DELIVERY: "bg-orange-100 text-orange-700",
  DELIVERED: "bg-green-100 text-green-700",
  CANCELLED: "bg-red-100 text-red-700",
};

export default async function OrdersPage() {
  const session = await auth();
  if (!session) redirect("/login");

  const customer = await prisma.customer.findUnique({
    where: { userId: session.user.id },
    include: {
      orders: {
        include: { items: { include: { product: true } } },
        orderBy: { createdAt: "desc" },
      },
    },
  });

  const orders = customer?.orders ?? [];

  return (
    <main className="max-w-4xl mx-auto px-6 py-8">
      <h1 className="text-3xl font-bold mb-6">My Orders</h1>
      {orders.length === 0 ? (
        <div className="bg-white p-12 rounded-2xl shadow-sm border text-center">
          <p className="text-gray-500 mb-4">No orders yet</p>
          <Link href="/customer/products" className="inline-block px-6 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700">
            Browse products
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((o) => (
            <Link key={o.id} href={`/customer/orders/${o.id}`} className="block bg-white p-6 rounded-xl shadow-sm border hover:shadow-md transition">
              <div className="flex justify-between items-start mb-3">
                <div>
                  <p className="font-bold">Order #{o.orderNumber}</p>
                  <p className="text-sm text-gray-500">{new Date(o.createdAt).toLocaleString()}</p>
                </div>
                <span className={`px-3 py-1 rounded-full text-xs font-medium ${STATUS_COLORS[o.status] ?? "bg-gray-100"}`}>
                  {o.status.replace(/_/g, " ")}
                </span>
              </div>
              <div className="text-sm text-gray-600 mb-3">
                {o.items.length} item(s) · {o.paymentMethod === "COD" ? "Cash on Delivery" : "Online Payment"}
              </div>
              <div className="flex justify-between items-center pt-3 border-t">
                <p className="text-sm text-emerald-700">View details →</p>
                <p className="font-bold text-emerald-700">Rs. {o.total.toFixed(2)}</p>
              </div>
            </Link>
          ))}
        </div>
      )}
    </main>
  );
}
'@
Write-FileUtf8 "$PWD\src\app\customer\orders\page.tsx" $customerOrdersList

# ===== Report issue form =====
$reportForm = @'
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
      {sent && <p className="text-green-600 text-sm">✓ Reported. Admin will respond soon.</p>}
      <div className="flex gap-2">
        <button type="button" onClick={() => setOpen(false)} className="flex-1 border py-2 rounded-lg text-sm">Cancel</button>
        <button type="submit" disabled={loading} className="flex-1 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white py-2 rounded-lg text-sm font-medium">
          {loading ? "Sending..." : "Submit"}
        </button>
      </div>
    </form>
  );
}
'@
Write-FileUtf8 "$PWD\src\components\ReportIssueForm.tsx" $reportForm

# ===== Complaints API =====
$complaintsApi = @'
import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

export async function POST(req: Request) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { orderId, issueType, message } = await req.json();
  const customer = await prisma.customer.findUnique({ where: { userId: session.user.id } });
  if (!customer) return NextResponse.json({ error: "No customer" }, { status: 404 });

  const c = await prisma.complaint.create({
    data: { orderId: orderId || null, customerId: customer.id, issueType, message },
  });
  return NextResponse.json(c);
}
'@
Write-FileUtf8 "$PWD\src\app\api\complaints\route.ts" $complaintsApi

Write-Host "`n>>> Clearing cache..." -ForegroundColor Cyan
Remove-Item -Recurse -Force .next -ErrorAction SilentlyContinue

Write-Host "`n=========================================" -ForegroundColor Green
Write-Host "  SPRINT 3 PART B2 COMPLETE!" -ForegroundColor Green
Write-Host "=========================================" -ForegroundColor Green
Write-Host "`nRun: npm run dev" -ForegroundColor Yellow