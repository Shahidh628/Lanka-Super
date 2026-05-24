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

Write-Host "`n>>> Sprint 3 Part C: Leaflet maps + live tracking" -ForegroundColor Cyan

# ===== Leaflet CSS in layout =====
Write-Host ">>> Adding Leaflet CSS to globals..." -ForegroundColor Cyan
$globalsPath = "$PWD\src\app\globals.css"
$css = Get-Content $globalsPath -Raw
if ($css -notmatch 'leaflet\.css') {
    $css = "@import 'leaflet/dist/leaflet.css';`n" + $css
    [System.IO.File]::WriteAllText($globalsPath, $css)
    Write-Host "Added Leaflet CSS" -ForegroundColor Green
} else {
    Write-Host "Leaflet CSS already present" -ForegroundColor Yellow
}

# ===== Map picker (used on checkout) =====
$mapPicker = @'
"use client";
import { useEffect, useState } from "react";
import dynamic from "next/dynamic";

const MapContainer = dynamic(() => import("react-leaflet").then(m => m.MapContainer), { ssr: false });
const TileLayer = dynamic(() => import("react-leaflet").then(m => m.TileLayer), { ssr: false });
const Marker = dynamic(() => import("react-leaflet").then(m => m.Marker), { ssr: false });
const useMapEvents = dynamic(() => import("react-leaflet").then(m => m.useMapEvents as never), { ssr: false }) as never;

// Default: Negombo, Sri Lanka (from your location)
const DEFAULT_CENTER: [number, number] = [7.2086, 79.8358];

function ClickPicker({ onPick }: { onPick: (lat: number, lng: number) => void }) {
  const ReactLeaflet = require("react-leaflet");
  ReactLeaflet.useMapEvents({
    click(e: { latlng: { lat: number; lng: number } }) {
      onPick(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
}

export default function MapPicker({ onChange }: { onChange: (lat: number, lng: number) => void }) {
  const [position, setPosition] = useState<[number, number] | null>(null);
  const [icon, setIcon] = useState<unknown>(null);

  useEffect(() => {
    import("leaflet").then((L) => {
      const i = L.icon({
        iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
        iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
        shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
        iconSize: [25, 41], iconAnchor: [12, 41],
      });
      setIcon(i);
    });
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const p: [number, number] = [pos.coords.latitude, pos.coords.longitude];
          setPosition(p);
          onChange(p[0], p[1]);
        },
        () => {}
      );
    }
  }, []);

  function handlePick(lat: number, lng: number) {
    setPosition([lat, lng]);
    onChange(lat, lng);
  }

  return (
    <div className="space-y-2">
      <div className="h-72 rounded-xl overflow-hidden border">
        <MapContainer center={position ?? DEFAULT_CENTER} zoom={13} style={{ height: "100%", width: "100%" }}>
          <TileLayer attribution='&copy; OpenStreetMap' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
          {position && icon && <Marker position={position} icon={icon as never} />}
          <ClickPicker onPick={handlePick} />
        </MapContainer>
      </div>
      <p className="text-xs text-gray-500">
        Click on the map to pin your exact delivery location
        {position && ` · ${position[0].toFixed(5)}, ${position[1].toFixed(5)}`}
      </p>
    </div>
  );
}
'@
Write-FileUtf8 "$PWD\src\components\MapPicker.tsx" $mapPicker

# ===== Updated CheckoutForm with map picker =====
$checkoutForm = @'
"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import MapPicker from "./MapPicker";

export default function CheckoutForm({ defaultName }: { defaultName: string }) {
  const router = useRouter();
  const [form, setForm] = useState({
    fullName: defaultName, phone: "", addressLine: "", city: "", postalCode: "",
    paymentMethod: "COD", latitude: 0, longitude: 0,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true); setError("");
    const res = await fetch("/api/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    setLoading(false);
    if (!res.ok) { setError("Failed to place order. Please try again."); return; }
    const data = await res.json();
    router.push(`/customer/orders/success?orderNumber=${data.orderNumber}`);
  }

  return (
    <form onSubmit={handleSubmit} className="bg-white p-6 rounded-2xl shadow-sm border space-y-4">
      <h3 className="font-bold text-lg mb-2">Delivery Information</h3>

      <div>
        <label className="block text-sm font-medium mb-1">Full Name</label>
        <input required value={form.fullName} onChange={e => setForm({...form, fullName: e.target.value})}
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none" />
      </div>
      <div>
        <label className="block text-sm font-medium mb-1">Phone Number</label>
        <input required type="tel" placeholder="07X XXX XXXX" value={form.phone} onChange={e => setForm({...form, phone: e.target.value})}
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none" />
      </div>
      <div>
        <label className="block text-sm font-medium mb-1">Address</label>
        <input required value={form.addressLine} onChange={e => setForm({...form, addressLine: e.target.value})}
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none" />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium mb-1">City</label>
          <input required value={form.city} onChange={e => setForm({...form, city: e.target.value})}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none" />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Postal Code</label>
          <input value={form.postalCode} onChange={e => setForm({...form, postalCode: e.target.value})}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none" />
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium mb-2">Pin Your Location on Map</label>
        <MapPicker onChange={(lat, lng) => setForm(prev => ({ ...prev, latitude: lat, longitude: lng }))} />
      </div>

      <div className="pt-2">
        <label className="block text-sm font-medium mb-2">Payment Method</label>
        <div className="space-y-2">
          <label className="flex items-center gap-3 p-3 border rounded-lg cursor-pointer hover:bg-gray-50">
            <input type="radio" name="payment" value="COD" checked={form.paymentMethod === "COD"}
              onChange={e => setForm({...form, paymentMethod: e.target.value})} />
            <div>
              <p className="font-medium">Cash on Delivery</p>
              <p className="text-sm text-gray-500">Pay when you receive your order</p>
            </div>
          </label>
          <label className="flex items-center gap-3 p-3 border rounded-lg cursor-pointer hover:bg-gray-50 opacity-60">
            <input type="radio" name="payment" value="ONLINE" checked={form.paymentMethod === "ONLINE"}
              onChange={e => setForm({...form, paymentMethod: e.target.value})} />
            <div>
              <p className="font-medium">Online Payment</p>
              <p className="text-sm text-gray-500">Coming soon</p>
            </div>
          </label>
        </div>
      </div>

      {error && <p className="text-red-600 text-sm">{error}</p>}

      <button type="submit" disabled={loading}
        className="w-full bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white py-3 rounded-lg font-medium">
        {loading ? "Placing order..." : "Place Order"}
      </button>
    </form>
  );
}
'@
Write-FileUtf8 "$PWD\src\components\CheckoutForm.tsx" $checkoutForm

# ===== Update orders API to save lat/lng =====
$ordersApi = @'
import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

const DELIVERY_FEE = 250;

export async function POST(req: Request) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const { fullName, phone, addressLine, city, postalCode, paymentMethod, latitude, longitude } = body;

  const customer = await prisma.customer.findUnique({
    where: { userId: session.user.id },
    include: { carts: { include: { items: { include: { product: true } } } } },
  });
  if (!customer) return NextResponse.json({ error: "Customer not found" }, { status: 404 });

  const cart = customer.carts[0];
  if (!cart || cart.items.length === 0) return NextResponse.json({ error: "Cart is empty" }, { status: 400 });

  const subtotal = cart.items.reduce((s, i) => s + i.product.price * i.quantity, 0);
  const total = subtotal + DELIVERY_FEE;

  const address = await prisma.address.create({
    data: {
      customerId: customer.id, fullName, phone, addressLine, city,
      postalCode: postalCode || null,
      latitude: latitude || null,
      longitude: longitude || null,
    },
  });

  const orderNumber = "ORD" + Date.now().toString().slice(-8);

  const order = await prisma.order.create({
    data: {
      orderNumber, customerId: customer.id, addressId: address.id,
      subtotal, deliveryFee: DELIVERY_FEE, total, paymentMethod, status: "PENDING",
      items: {
        create: cart.items.map((i) => ({ productId: i.product.id, quantity: i.quantity, price: i.product.price })),
      },
    },
  });

  await prisma.cartItem.deleteMany({ where: { cartId: cart.id } });
  return NextResponse.json({ orderNumber: order.orderNumber, id: order.id });
}
'@
Write-FileUtf8 "$PWD\src\app\api\orders\route.ts" $ordersApi

# ===== Tracking map component (read-only with auto-refresh) =====
$trackingMap = @'
"use client";
import { useEffect, useState } from "react";
import dynamic from "next/dynamic";

const MapContainer = dynamic(() => import("react-leaflet").then(m => m.MapContainer), { ssr: false });
const TileLayer = dynamic(() => import("react-leaflet").then(m => m.TileLayer), { ssr: false });
const Marker = dynamic(() => import("react-leaflet").then(m => m.Marker), { ssr: false });
const Popup = dynamic(() => import("react-leaflet").then(m => m.Popup), { ssr: false });
const Polyline = dynamic(() => import("react-leaflet").then(m => m.Polyline), { ssr: false });

type Props = {
  orderId: string;
  customerLat: number;
  customerLng: number;
};

export default function TrackingMap({ orderId, customerLat, customerLng }: Props) {
  const [partnerPos, setPartnerPos] = useState<[number, number] | null>(null);
  const [icons, setIcons] = useState<{ customer: unknown; partner: unknown } | null>(null);

  useEffect(() => {
    import("leaflet").then((L) => {
      const customer = L.divIcon({
        html: '<div style="background:#10b981;width:32px;height:32px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);border:3px solid white;box-shadow:0 2px 6px rgba(0,0,0,.4);display:flex;align-items:center;justify-content:center"><span style="transform:rotate(45deg);color:white;font-size:14px;font-weight:bold">🏠</span></div>',
        className: "", iconSize: [32, 32], iconAnchor: [16, 32],
      });
      const partner = L.divIcon({
        html: '<div style="background:#3b82f6;width:32px;height:32px;border-radius:50%;border:3px solid white;box-shadow:0 2px 6px rgba(0,0,0,.4);display:flex;align-items:center;justify-content:center"><span style="font-size:16px">🛵</span></div>',
        className: "", iconSize: [32, 32], iconAnchor: [16, 16],
      });
      setIcons({ customer, partner });
    });
  }, []);

  useEffect(() => {
    async function fetchLocation() {
      const res = await fetch(`/api/orders/${orderId}/location`);
      if (res.ok) {
        const data = await res.json();
        if (data.lat && data.lng) setPartnerPos([data.lat, data.lng]);
      }
    }
    fetchLocation();
    const interval = setInterval(fetchLocation, 5000);
    return () => clearInterval(interval);
  }, [orderId]);

  const center: [number, number] = partnerPos
    ? [(partnerPos[0] + customerLat) / 2, (partnerPos[1] + customerLng) / 2]
    : [customerLat, customerLng];

  return (
    <div className="h-80 rounded-xl overflow-hidden border">
      <MapContainer center={center} zoom={13} style={{ height: "100%", width: "100%" }}>
        <TileLayer attribution='&copy; OpenStreetMap' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
        {icons && (
          <>
            <Marker position={[customerLat, customerLng]} icon={icons.customer as never}>
              <Popup>Your delivery address</Popup>
            </Marker>
            {partnerPos && (
              <Marker position={partnerPos} icon={icons.partner as never}>
                <Popup>Delivery partner</Popup>
              </Marker>
            )}
            {partnerPos && (
              <Polyline positions={[partnerPos, [customerLat, customerLng]]} color="#10b981" weight={3} dashArray="6 8" />
            )}
          </>
        )}
      </MapContainer>
    </div>
  );
}
'@
Write-FileUtf8 "$PWD\src\components\TrackingMap.tsx" $trackingMap

# ===== Delivery rider live location updater (client) =====
$locationUpdater = @'
"use client";
import { useEffect, useState } from "react";

export default function LiveLocationUpdater({ orderId, active }: { orderId: string; active: boolean }) {
  const [status, setStatus] = useState<string>("idle");

  useEffect(() => {
    if (!active) { setStatus("idle"); return; }
    if (!navigator.geolocation) { setStatus("no geolocation"); return; }

    setStatus("starting...");
    const send = (lat: number, lng: number) => {
      fetch(`/api/delivery/orders/${orderId}/location`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lat, lng }),
      });
    };

    const id = navigator.geolocation.watchPosition(
      (pos) => {
        send(pos.coords.latitude, pos.coords.longitude);
        setStatus(`active (${pos.coords.latitude.toFixed(4)}, ${pos.coords.longitude.toFixed(4)})`);
      },
      (err) => setStatus("error: " + err.message),
      { enableHighAccuracy: true, maximumAge: 5000 }
    );

    return () => navigator.geolocation.clearWatch(id);
  }, [active, orderId]);

  return (
    <div className={`text-xs ${active ? "text-green-700" : "text-gray-500"}`}>
      Location sharing: {status}
    </div>
  );
}
'@
Write-FileUtf8 "$PWD\src\components\LiveLocationUpdater.tsx" $locationUpdater

# ===== Location APIs =====
$locationGetApi = @'
import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

type Params = Promise<{ id: string }>;

export async function GET(_req: Request, { params }: { params: Params }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  const order = await prisma.order.findUnique({
    where: { id },
    include: { deliveryPartner: true },
  });
  if (!order || !order.deliveryPartner) return NextResponse.json({ lat: null, lng: null });
  return NextResponse.json({ lat: order.deliveryPartner.currentLat, lng: order.deliveryPartner.currentLng });
}
'@
Write-FileUtf8 "$PWD\src\app\api\orders\[id]\location\route.ts" $locationGetApi

$locationPostApi = @'
import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

type Params = Promise<{ id: string }>;

export async function POST(req: Request, { params }: { params: Params }) {
  const session = await auth();
  if (!session || session.user.role !== "DELIVERY_PARTNER") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { id } = await params;
  const { lat, lng } = await req.json();

  const partner = await prisma.deliveryPartner.findUnique({ where: { userId: session.user.id } });
  if (!partner) return NextResponse.json({ error: "Not a partner" }, { status: 403 });

  const order = await prisma.order.findUnique({ where: { id } });
  if (!order || order.deliveryPartnerId !== partner.id) return NextResponse.json({ error: "Not your order" }, { status: 403 });

  await prisma.deliveryPartner.update({
    where: { id: partner.id },
    data: { currentLat: lat, currentLng: lng },
  });
  return NextResponse.json({ success: true });
}
'@
Write-FileUtf8 "$PWD\src\app\api\delivery\orders\[id]\location\route.ts" $locationPostApi

# ===== Updated customer order page with tracking map =====
$customerOrderDetail = @'
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import OrderChat from "@/components/OrderChat";
import ReportIssueForm from "@/components/ReportIssueForm";
import TrackingMap from "@/components/TrackingMap";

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
  const showMap = order.status === "OUT_FOR_DELIVERY" && order.address.latitude && order.address.longitude;

  return (
    <main className="max-w-4xl mx-auto px-6 py-8">
      <Link href="/customer/orders" className="text-emerald-700 hover:underline mb-4 inline-block">← Back to orders</Link>
      <h2 className="text-3xl font-bold mb-2">Order #{order.orderNumber}</h2>
      <p className="text-gray-500 mb-6">{new Date(order.createdAt).toLocaleString()}</p>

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

      {showMap && (
        <div className="bg-white p-6 rounded-2xl shadow-sm border mb-6">
          <h3 className="font-bold mb-3">🗺️ Live Tracking</h3>
          <TrackingMap orderId={order.id} customerLat={order.address.latitude!} customerLng={order.address.longitude!} />
          <p className="text-xs text-gray-500 mt-2">Map updates every 5 seconds</p>
        </div>
      )}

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

          {order.deliveryPartner && <OrderChat orderId={order.id} sender="CUSTOMER" />}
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

# ===== Updated delivery order page with map + live updater =====
$deliveryOrder = @'
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import DeliveryOrderActions from "@/components/DeliveryOrderActions";
import OrderChat from "@/components/OrderChat";
import TrackingMap from "@/components/TrackingMap";
import LiveLocationUpdater from "@/components/LiveLocationUpdater";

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

  const showMap = order.address.latitude && order.address.longitude;
  const isActive = order.status === "OUT_FOR_DELIVERY";

  return (
    <main className="max-w-5xl mx-auto px-6 py-8">
      <Link href="/delivery" className="text-blue-700 hover:underline mb-4 inline-block">← Back to my orders</Link>
      <h2 className="text-3xl font-bold mb-2">Order #{order.orderNumber}</h2>
      <p className="text-gray-500 mb-6">Status: {order.status.replace(/_/g, " ")}</p>

      {showMap && (
        <div className="bg-white p-6 rounded-2xl shadow-sm border mb-6">
          <div className="flex justify-between items-center mb-3">
            <h3 className="font-bold">🗺️ Navigation</h3>
            <a target="_blank" rel="noopener"
              href={`https://www.openstreetmap.org/directions?to=${order.address.latitude},${order.address.longitude}`}
              className="text-sm text-blue-700 hover:underline">
              Open directions ↗
            </a>
          </div>
          <TrackingMap orderId={order.id} customerLat={order.address.latitude!} customerLng={order.address.longitude!} />
          <div className="mt-3">
            <LiveLocationUpdater orderId={order.id} active={isActive} />
          </div>
        </div>
      )}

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

Write-Host "`n>>> Clearing cache..." -ForegroundColor Cyan
Remove-Item -Recurse -Force .next -ErrorAction SilentlyContinue

Write-Host "`n=========================================" -ForegroundColor Green
Write-Host "  SPRINT 3 PART C COMPLETE!" -ForegroundColor Green
Write-Host "  SPRINT 3 IS DONE! 🎉" -ForegroundColor Green
Write-Host "=========================================" -ForegroundColor Green
Write-Host "`nRun: npm run dev" -ForegroundColor Yellow