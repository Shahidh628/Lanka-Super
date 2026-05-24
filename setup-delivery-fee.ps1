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

Write-Host "`n>>> Adding ShopConfig + dynamic delivery fee" -ForegroundColor Cyan

# ===== Updated schema with ShopConfig =====
$schema = @'
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "sqlite"
  url      = env("DATABASE_URL")
}

model User {
  id        String   @id @default(cuid())
  email     String   @unique
  password  String
  name      String
  phone     String?
  role      String   @default("CUSTOMER")
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
  customer        Customer?
  admin           Admin?
  deliveryPartner DeliveryPartner?
}

model Customer {
  id        String   @id @default(cuid())
  userId    String   @unique
  address   String?
  city      String?
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  createdAt DateTime @default(now())
  carts     Cart[]
  orders    Order[]
  addresses Address[]
  complaints Complaint[]
  chatMessages ChatMessage[] @relation("CustomerMessages")
}

model Admin {
  id        String   @id @default(cuid())
  userId    String   @unique
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  createdAt DateTime @default(now())
}

model DeliveryPartner {
  id            String   @id @default(cuid())
  userId        String   @unique
  vehicleType   String?
  licenseNumber String?
  isAvailable   Boolean  @default(true)
  currentLat    Float?
  currentLng    Float?
  user          User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  createdAt     DateTime @default(now())
  orders        Order[]
  chatMessages  ChatMessage[] @relation("PartnerMessages")
}

model Category {
  id        String    @id @default(cuid())
  name      String    @unique
  slug      String    @unique
  icon      String?
  products  Product[]
  createdAt DateTime  @default(now())
}

model Product {
  id          String   @id @default(cuid())
  name        String
  description String?
  price       Float
  unit        String   @default("each")
  stock       Int      @default(0)
  imageUrl    String?
  isAvailable Boolean  @default(true)
  categoryId  String
  category    Category @relation(fields: [categoryId], references: [id])
  cartItems   CartItem[]
  orderItems  OrderItem[]
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt
}

model Cart {
  id         String     @id @default(cuid())
  customerId String     @unique
  customer   Customer   @relation(fields: [customerId], references: [id], onDelete: Cascade)
  items      CartItem[]
  createdAt  DateTime   @default(now())
  updatedAt  DateTime   @updatedAt
}

model CartItem {
  id        String   @id @default(cuid())
  cartId    String
  productId String
  quantity  Int      @default(1)
  cart      Cart     @relation(fields: [cartId], references: [id], onDelete: Cascade)
  product   Product  @relation(fields: [productId], references: [id], onDelete: Cascade)
  createdAt DateTime @default(now())
  @@unique([cartId, productId])
}

model Address {
  id         String   @id @default(cuid())
  customerId String
  fullName   String
  phone      String
  addressLine String
  city       String
  postalCode String?
  latitude   Float?
  longitude  Float?
  isDefault  Boolean  @default(false)
  customer   Customer @relation(fields: [customerId], references: [id], onDelete: Cascade)
  orders     Order[]
  createdAt  DateTime @default(now())
}

model Order {
  id                String   @id @default(cuid())
  orderNumber       String   @unique
  customerId        String
  addressId         String
  deliveryPartnerId String?
  subtotal          Float
  deliveryFee       Float
  total             Float
  paymentMethod     String
  paymentStatus     String   @default("PENDING")
  status            String   @default("PENDING")
  otp               String?
  rejectionReason   String?
  customer          Customer @relation(fields: [customerId], references: [id])
  address           Address  @relation(fields: [addressId], references: [id])
  deliveryPartner   DeliveryPartner? @relation(fields: [deliveryPartnerId], references: [id])
  items             OrderItem[]
  chatMessages      ChatMessage[]
  complaints        Complaint[]
  createdAt         DateTime @default(now())
  updatedAt         DateTime @updatedAt
}

model OrderItem {
  id        String  @id @default(cuid())
  orderId   String
  productId String
  quantity  Int
  price     Float
  order     Order   @relation(fields: [orderId], references: [id], onDelete: Cascade)
  product   Product @relation(fields: [productId], references: [id])
}

model ChatMessage {
  id                String           @id @default(cuid())
  orderId           String
  customerId        String?
  deliveryPartnerId String?
  sender            String
  message           String
  createdAt         DateTime         @default(now())
  order             Order            @relation(fields: [orderId], references: [id], onDelete: Cascade)
  customer          Customer?        @relation("CustomerMessages", fields: [customerId], references: [id])
  deliveryPartner   DeliveryPartner? @relation("PartnerMessages", fields: [deliveryPartnerId], references: [id])
}

model Complaint {
  id         String   @id @default(cuid())
  orderId    String?
  customerId String
  issueType  String
  message    String
  status     String   @default("OPEN")
  reply      String?
  order      Order?   @relation(fields: [orderId], references: [id])
  customer   Customer @relation(fields: [customerId], references: [id])
  createdAt  DateTime @default(now())
  updatedAt  DateTime @updatedAt
}

model ShopConfig {
  id           String   @id @default("default")
  shopName     String   @default("Smart Grocery Shop")
  shopAddress  String   @default("Negombo, Sri Lanka")
  shopLat      Float    @default(7.2086)
  shopLng      Float    @default(79.8358)
  baseFee      Float    @default(100)
  perKmRate    Float    @default(30)
  minFee       Float    @default(150)
  freeAboveKm  Float?
  updatedAt    DateTime @updatedAt @default(now())
}
'@
Write-FileUtf8 "$PWD\prisma\schema.prisma" $schema
Write-Host "Wrote schema.prisma" -ForegroundColor Green

Write-Host "`n>>> Running migration..." -ForegroundColor Cyan
npx prisma migrate dev --name shop_config

Write-Host "`n>>> Generating Prisma client..." -ForegroundColor Cyan
npx prisma generate

# ===== Seed default shop config =====
Write-Host ">>> Seeding default shop config..." -ForegroundColor Cyan
$seedShop = @'
import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();
async function main() {
  await prisma.shopConfig.upsert({
    where: { id: "default" },
    update: {},
    create: { id: "default" },
  });
  console.log("Shop config initialized: Negombo, Rs.100 base + Rs.30/km, min Rs.150");
}
main().finally(() => prisma.$disconnect());
'@
Write-FileUtf8 "$PWD\prisma\seed-shop.ts" $seedShop
npx tsx prisma/seed-shop.ts

# ===== Delivery fee utility =====
$deliveryFeeLib = @'
import { prisma } from "./prisma";

// Haversine: distance between two GPS coords in km
export function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371; // Earth radius in km
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

export async function getShopConfig() {
  let config = await prisma.shopConfig.findUnique({ where: { id: "default" } });
  if (!config) {
    config = await prisma.shopConfig.create({ data: { id: "default" } });
  }
  return config;
}

export async function calculateDeliveryFee(customerLat: number | null, customerLng: number | null) {
  const config = await getShopConfig();
  if (customerLat === null || customerLng === null) {
    return { fee: config.minFee, distance: 0, config };
  }
  const distance = haversineKm(config.shopLat, config.shopLng, customerLat, customerLng);
  if (config.freeAboveKm && distance > config.freeAboveKm) {
    // Optional: if distance very far, refuse or apply max
  }
  const raw = config.baseFee + distance * config.perKmRate;
  const fee = Math.max(raw, config.minFee);
  return { fee: Math.round(fee), distance: Math.round(distance * 10) / 10, config };
}
'@
Write-FileUtf8 "$PWD\src\lib\delivery.ts" $deliveryFeeLib

# ===== Public API: calculate delivery fee =====
$feeApi = @'
import { NextResponse } from "next/server";
import { calculateDeliveryFee } from "@/lib/delivery";

export async function POST(req: Request) {
  const { lat, lng } = await req.json();
  const result = await calculateDeliveryFee(lat ?? null, lng ?? null);
  return NextResponse.json({
    fee: result.fee,
    distance: result.distance,
    shopName: result.config.shopName,
  });
}

export async function GET() {
  const result = await calculateDeliveryFee(null, null);
  return NextResponse.json({
    minFee: result.config.minFee,
    baseFee: result.config.baseFee,
    perKmRate: result.config.perKmRate,
  });
}
'@
Write-FileUtf8 "$PWD\src\app\api\delivery-fee\route.ts" $feeApi

# ===== Updated orders API: use calculated fee =====
$ordersApi = @'
import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { calculateDeliveryFee } from "@/lib/delivery";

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
  const { fee: deliveryFee } = await calculateDeliveryFee(latitude ?? null, longitude ?? null);
  const total = subtotal + deliveryFee;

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
      subtotal, deliveryFee, total, paymentMethod, status: "PENDING",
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

# ===== Updated checkout page: pass shop config / show live fee =====
$checkout = @'
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import { getShopConfig } from "@/lib/delivery";
import CheckoutForm from "@/components/CheckoutForm";

export default async function CheckoutPage() {
  const session = await auth();
  if (!session) redirect("/login");

  const customer = await prisma.customer.findUnique({
    where: { userId: session.user.id },
    include: { carts: { include: { items: { include: { product: true } } } } },
  });
  const cart = customer?.carts[0];
  const items = cart?.items ?? [];
  if (items.length === 0) redirect("/customer/cart");

  const subtotal = items.reduce((s, i) => s + i.product.price * i.quantity, 0);
  const shop = await getShopConfig();

  return (
    <main className="max-w-4xl mx-auto px-6 py-8">
      <h1 className="text-3xl font-bold mb-6">Checkout</h1>
      <CheckoutForm
        defaultName={session.user.name}
        subtotal={subtotal}
        items={items.map(i => ({ id: i.id, name: i.product.name, qty: i.quantity, total: i.product.price * i.quantity }))}
        shopName={shop.shopName}
      />
    </main>
  );
}
'@
Write-FileUtf8 "$PWD\src\app\customer\checkout\page.tsx" $checkout

# ===== Updated CheckoutForm: live delivery fee =====
$checkoutForm = @'
"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import MapPicker from "./MapPicker";

type Item = { id: string; name: string; qty: number; total: number };

export default function CheckoutForm({ defaultName, subtotal, items, shopName }: { defaultName: string; subtotal: number; items: Item[]; shopName: string }) {
  const router = useRouter();
  const [form, setForm] = useState({
    fullName: defaultName, phone: "", addressLine: "", city: "", postalCode: "",
    paymentMethod: "COD", latitude: 0, longitude: 0,
  });
  const [feeInfo, setFeeInfo] = useState<{ fee: number; distance: number } | null>(null);
  const [feeLoading, setFeeLoading] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Recalculate fee whenever location changes
  useEffect(() => {
    if (!form.latitude || !form.longitude) return;
    setFeeLoading(true);
    const t = setTimeout(async () => {
      const res = await fetch("/api/delivery-fee", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lat: form.latitude, lng: form.longitude }),
      });
      if (res.ok) setFeeInfo(await res.json());
      setFeeLoading(false);
    }, 400);
    return () => clearTimeout(t);
  }, [form.latitude, form.longitude]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.latitude || !form.longitude) {
      setError("Please pin your delivery location on the map");
      return;
    }
    setLoading(true); setError("");
    const res = await fetch("/api/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    setLoading(false);
    if (!res.ok) { setError("Failed to place order"); return; }
    const data = await res.json();
    router.push(`/customer/orders/success?orderNumber=${data.orderNumber}`);
  }

  const fee = feeInfo?.fee ?? 0;
  const total = subtotal + fee;

  return (
    <div className="grid md:grid-cols-3 gap-6">
      <form onSubmit={handleSubmit} className="md:col-span-2 bg-white p-6 rounded-2xl shadow-sm border space-y-4">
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

        <button type="submit" disabled={loading || !feeInfo}
          className="w-full bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white py-3 rounded-lg font-medium">
          {loading ? "Placing order..." : !feeInfo ? "Pin location to continue" : `Place Order · Rs. ${total.toFixed(2)}`}
        </button>
      </form>

      <div className="bg-white p-6 rounded-2xl shadow-sm border h-fit">
        <h3 className="font-bold text-lg mb-4">Order Summary</h3>
        <div className="space-y-2 text-sm mb-4">
          {items.map((i) => (
            <div key={i.id} className="flex justify-between">
              <span className="truncate">{i.name} × {i.qty}</span>
              <span>Rs. {i.total.toFixed(2)}</span>
            </div>
          ))}
        </div>
        <div className="border-t pt-3 space-y-2 text-sm">
          <div className="flex justify-between"><span>Subtotal</span><span>Rs. {subtotal.toFixed(2)}</span></div>
          <div className="flex justify-between">
            <span>Delivery from {shopName}</span>
            <span>{feeLoading ? "..." : feeInfo ? `Rs. ${fee.toFixed(2)}` : "Pin location"}</span>
          </div>
          {feeInfo && <div className="text-xs text-gray-500 text-right">Distance: {feeInfo.distance} km</div>}
          <div className="flex justify-between font-bold pt-2 border-t"><span>Total</span><span>Rs. {total.toFixed(2)}</span></div>
        </div>
      </div>
    </div>
  );
}
'@
Write-FileUtf8 "$PWD\src\components\CheckoutForm.tsx" $checkoutForm

# ===== Updated cart page: show indicative fee (since exact needs location) =====
$cartPage = @'
import Link from "next/link";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import { getShopConfig } from "@/lib/delivery";
import CartItemRow from "@/components/CartItemRow";

export default async function CartPage() {
  const session = await auth();
  if (!session) redirect("/login");

  const customer = await prisma.customer.findUnique({
    where: { userId: session.user.id },
    include: { carts: { include: { items: { include: { product: true } } } } },
  });

  const cart = customer?.carts[0];
  const items = cart?.items ?? [];
  const subtotal = items.reduce((s, i) => s + i.product.price * i.quantity, 0);
  const shop = await getShopConfig();

  return (
    <main className="max-w-4xl mx-auto px-6 py-8">
      <h1 className="text-3xl font-bold mb-6">Your Cart</h1>

      {items.length === 0 ? (
        <div className="bg-white p-12 rounded-2xl shadow-sm border text-center">
          <p className="text-gray-500 mb-4">Your cart is empty</p>
          <Link href="/customer/products" className="inline-block px-6 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700">
            Browse products
          </Link>
        </div>
      ) : (
        <div className="grid md:grid-cols-3 gap-6">
          <div className="md:col-span-2 space-y-3">
            {items.map((item) => (
              <CartItemRow key={item.id} item={{
                id: item.id, quantity: item.quantity,
                product: {
                  id: item.product.id, name: item.product.name, price: item.product.price,
                  unit: item.product.unit, imageUrl: item.product.imageUrl,
                },
              }} />
            ))}
          </div>
          <div className="bg-white p-6 rounded-2xl shadow-sm border h-fit">
            <h3 className="font-bold text-lg mb-4">Order Summary</h3>
            <div className="space-y-2 mb-4">
              <div className="flex justify-between text-sm">
                <span>Subtotal</span><span>Rs. {subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-xs text-gray-500">
                <span>Delivery (from {shop.shopName})</span>
                <span>Min Rs. {shop.minFee.toFixed(0)}</span>
              </div>
              <p className="text-xs text-gray-400 italic">Final fee calculated at checkout based on your location</p>
              <div className="border-t pt-2 flex justify-between font-bold">
                <span>Subtotal</span><span>Rs. {subtotal.toFixed(2)}</span>
              </div>
            </div>
            <Link href="/customer/checkout" className="block w-full text-center bg-emerald-600 hover:bg-emerald-700 text-white py-3 rounded-lg font-medium">
              Proceed to Checkout
            </Link>
          </div>
        </div>
      )}
    </main>
  );
}
'@
Write-FileUtf8 "$PWD\src\app\customer\cart\page.tsx" $cartPage

# ===== Admin Settings page =====
$adminSettings = @'
import { getShopConfig } from "@/lib/delivery";
import ShopSettingsForm from "@/components/ShopSettingsForm";

export default async function AdminSettingsPage() {
  const config = await getShopConfig();
  return (
    <main className="max-w-3xl mx-auto px-6 py-8">
      <h2 className="text-3xl font-bold mb-2">Shop Settings</h2>
      <p className="text-gray-600 mb-6">Configure your shop location and delivery pricing</p>
      <ShopSettingsForm config={{
        shopName: config.shopName,
        shopAddress: config.shopAddress,
        shopLat: config.shopLat,
        shopLng: config.shopLng,
        baseFee: config.baseFee,
        perKmRate: config.perKmRate,
        minFee: config.minFee,
      }} />
    </main>
  );
}
'@
Write-FileUtf8 "$PWD\src\app\admin\settings\page.tsx" $adminSettings

# ===== ShopSettingsForm component =====
$shopForm = @'
"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import MapPicker from "./MapPicker";

type Config = {
  shopName: string; shopAddress: string;
  shopLat: number; shopLng: number;
  baseFee: number; perKmRate: number; minFee: number;
};

export default function ShopSettingsForm({ config }: { config: Config }) {
  const router = useRouter();
  const [form, setForm] = useState({
    shopName: config.shopName,
    shopAddress: config.shopAddress,
    shopLat: config.shopLat,
    shopLng: config.shopLng,
    baseFee: config.baseFee.toString(),
    perKmRate: config.perKmRate.toString(),
    minFee: config.minFee.toString(),
  });
  const [loading, setLoading] = useState(false);
  const [saved, setSaved] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true); setSaved(false);
    const res = await fetch("/api/admin/shop", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...form,
        baseFee: parseFloat(form.baseFee),
        perKmRate: parseFloat(form.perKmRate),
        minFee: parseFloat(form.minFee),
      }),
    });
    setLoading(false);
    if (res.ok) { setSaved(true); router.refresh(); }
  }

  // Sample fee preview
  const base = parseFloat(form.baseFee) || 0;
  const rate = parseFloat(form.perKmRate) || 0;
  const min = parseFloat(form.minFee) || 0;
  const at5km = Math.max(base + 5 * rate, min);
  const at10km = Math.max(base + 10 * rate, min);
  const at20km = Math.max(base + 20 * rate, min);

  return (
    <form onSubmit={submit} className="space-y-6">
      <div className="bg-white p-6 rounded-2xl shadow-sm border space-y-4">
        <h3 className="font-bold">Shop Details</h3>
        <div>
          <label className="block text-sm font-medium mb-1">Shop Name</label>
          <input required value={form.shopName} onChange={e => setForm({...form, shopName: e.target.value})}
            className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none" />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Shop Address</label>
          <input value={form.shopAddress} onChange={e => setForm({...form, shopAddress: e.target.value})}
            className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none" />
        </div>
        <div>
          <label className="block text-sm font-medium mb-2">Shop Location (pin on map)</label>
          <MapPicker onChange={(lat, lng) => setForm(prev => ({ ...prev, shopLat: lat, shopLng: lng }))} />
          <p className="text-xs text-gray-500 mt-1">Current: {form.shopLat.toFixed(5)}, {form.shopLng.toFixed(5)}</p>
        </div>
      </div>

      <div className="bg-white p-6 rounded-2xl shadow-sm border space-y-4">
        <h3 className="font-bold">Delivery Pricing</h3>
        <div className="grid grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium mb-1">Base Fee (Rs.)</label>
            <input required type="number" step="0.01" value={form.baseFee} onChange={e => setForm({...form, baseFee: e.target.value})}
              className="w-full px-4 py-2 border rounded-lg" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Per km (Rs.)</label>
            <input required type="number" step="0.01" value={form.perKmRate} onChange={e => setForm({...form, perKmRate: e.target.value})}
              className="w-full px-4 py-2 border rounded-lg" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Minimum Fee (Rs.)</label>
            <input required type="number" step="0.01" value={form.minFee} onChange={e => setForm({...form, minFee: e.target.value})}
              className="w-full px-4 py-2 border rounded-lg" />
          </div>
        </div>

        <div className="bg-emerald-50 p-4 rounded-lg text-sm">
          <p className="font-medium text-emerald-800 mb-2">Fee preview:</p>
          <div className="grid grid-cols-3 gap-3 text-emerald-900">
            <div className="text-center">
              <p className="text-xs">5 km</p>
              <p className="font-bold">Rs. {at5km.toFixed(0)}</p>
            </div>
            <div className="text-center">
              <p className="text-xs">10 km</p>
              <p className="font-bold">Rs. {at10km.toFixed(0)}</p>
            </div>
            <div className="text-center">
              <p className="text-xs">20 km</p>
              <p className="font-bold">Rs. {at20km.toFixed(0)}</p>
            </div>
          </div>
          <p className="text-xs text-emerald-700 mt-2 italic">Formula: Base + (km × per-km rate), minimum {min}</p>
        </div>
      </div>

      {saved && <p className="text-green-600 text-sm">✓ Settings saved</p>}
      <button type="submit" disabled={loading}
        className="w-full bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white py-3 rounded-lg font-medium">
        {loading ? "Saving..." : "Save Settings"}
      </button>
    </form>
  );
}
'@
Write-FileUtf8 "$PWD\src\components\ShopSettingsForm.tsx" $shopForm

# ===== Shop config API =====
$shopApi = @'
import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

export async function PATCH(req: Request) {
  const session = await auth();
  if (!session || session.user.role !== "ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const data = await req.json();
  const updated = await prisma.shopConfig.upsert({
    where: { id: "default" },
    update: {
      shopName: data.shopName,
      shopAddress: data.shopAddress,
      shopLat: data.shopLat,
      shopLng: data.shopLng,
      baseFee: data.baseFee,
      perKmRate: data.perKmRate,
      minFee: data.minFee,
    },
    create: {
      id: "default",
      shopName: data.shopName,
      shopAddress: data.shopAddress,
      shopLat: data.shopLat,
      shopLng: data.shopLng,
      baseFee: data.baseFee,
      perKmRate: data.perKmRate,
      minFee: data.minFee,
    },
  });
  return NextResponse.json(updated);
}
'@
Write-FileUtf8 "$PWD\src\app\api\admin\shop\route.ts" $shopApi

# ===== Add Settings link to admin nav =====
Write-Host ">>> Updating admin nav with Settings link..." -ForegroundColor Cyan
$adminLayout = @'
import Link from "next/link";
import { auth, signOut } from "@/auth";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-emerald-700 text-white">
        <div className="max-w-7xl mx-auto px-6 py-3 flex justify-between items-center">
          <div className="flex items-center gap-6">
            <Link href="/admin" className="text-xl font-bold">Admin Panel</Link>
            <Link href="/admin" className="text-sm hover:text-emerald-100">Dashboard</Link>
            <Link href="/admin/products" className="text-sm hover:text-emerald-100">Products</Link>
            <Link href="/admin/orders" className="text-sm hover:text-emerald-100">Orders</Link>
            <Link href="/admin/partners" className="text-sm hover:text-emerald-100">Delivery Partners</Link>
            <Link href="/admin/complaints" className="text-sm hover:text-emerald-100">Complaints</Link>
            <Link href="/admin/settings" className="text-sm hover:text-emerald-100">Settings</Link>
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
Write-FileUtf8 "$PWD\src\app\admin\layout.tsx" $adminLayout

Write-Host "`n>>> Clearing cache..." -ForegroundColor Cyan
Remove-Item -Recurse -Force .next -ErrorAction SilentlyContinue

Write-Host "`n=========================================" -ForegroundColor Green
Write-Host "  DELIVERY FEE SETUP COMPLETE!" -ForegroundColor Green
Write-Host "=========================================" -ForegroundColor Green
Write-Host "`nRun: npm run dev" -ForegroundColor Yellow
Write-Host "`nDefault shop: Negombo, Rs.100 base + Rs.30/km, min Rs.150" -ForegroundColor Cyan
Write-Host "Admin > Settings to change" -ForegroundColor Cyan