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

Write-Host "`n>>> Sprint 3 Part A: Schema + Admin Products" -ForegroundColor Cyan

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
'@
Write-FileUtf8 "$PWD\prisma\schema.prisma" $schema
Write-Host "Wrote schema.prisma" -ForegroundColor Green

Write-Host "`n>>> Running migration..." -ForegroundColor Cyan
npx prisma migrate dev --name sprint3_delivery_chat_otp

Write-Host "`n>>> Generating Prisma client..." -ForegroundColor Cyan
npx prisma generate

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

$adminDash = @'
import Link from "next/link";
import { prisma } from "@/lib/prisma";

export default async function AdminDashboard() {
  const [totalOrders, totalCustomers, totalProducts, pendingOrders, deliveredOrders, openComplaints, earnings] =
    await Promise.all([
      prisma.order.count(),
      prisma.customer.count(),
      prisma.product.count(),
      prisma.order.count({ where: { status: "PENDING" } }),
      prisma.order.count({ where: { status: "DELIVERED" } }),
      prisma.complaint.count({ where: { status: "OPEN" } }),
      prisma.order.aggregate({ _sum: { total: true }, where: { status: "DELIVERED" } }),
    ]);

  return (
    <main className="max-w-7xl mx-auto px-6 py-8">
      <h2 className="text-3xl font-bold mb-6">Dashboard Overview</h2>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <Stat label="Total Orders" value={totalOrders.toString()} />
        <Stat label="Customers" value={totalCustomers.toString()} />
        <Stat label="Products" value={totalProducts.toString()} />
        <Stat label="Earnings" value={`Rs. ${(earnings._sum.total ?? 0).toFixed(2)}`} highlight />
        <Stat label="Pending Orders" value={pendingOrders.toString()} warning />
        <Stat label="Delivered" value={deliveredOrders.toString()} />
        <Stat label="Open Complaints" value={openComplaints.toString()} warning={openComplaints > 0} />
      </div>

      <h3 className="text-xl font-bold mb-4">Quick Actions</h3>
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <QuickAction href="/admin/products" title="Manage Products" desc="Add, edit, or remove products" />
        <QuickAction href="/admin/orders" title="View Orders" desc="See all customer orders" />
        <QuickAction href="/admin/partners" title="Delivery Partners" desc="Manage delivery riders" />
        <QuickAction href="/admin/complaints" title="Complaints" desc="Customer issue reports" />
      </div>
    </main>
  );
}

function Stat({ label, value, highlight, warning }: { label: string; value: string; highlight?: boolean; warning?: boolean }) {
  const color = highlight ? "text-emerald-700" : warning ? "text-orange-600" : "text-gray-900";
  return (
    <div className="bg-white p-5 rounded-xl shadow-sm border">
      <p className="text-sm text-gray-500">{label}</p>
      <p className={`text-2xl font-bold mt-1 ${color}`}>{value}</p>
    </div>
  );
}

function QuickAction({ href, title, desc }: { href: string; title: string; desc: string }) {
  return (
    <Link href={href} className="bg-white p-6 rounded-xl shadow-sm border hover:shadow-md transition">
      <h3 className="font-semibold text-lg mb-1">{title}</h3>
      <p className="text-sm text-gray-500">{desc}</p>
    </Link>
  );
}
'@
Write-FileUtf8 "$PWD\src\app\admin\page.tsx" $adminDash

$adminProducts = @'
import Link from "next/link";
import Image from "next/image";
import { prisma } from "@/lib/prisma";
import DeleteProductButton from "@/components/DeleteProductButton";

export default async function AdminProductsPage() {
  const products = await prisma.product.findMany({
    include: { category: true },
    orderBy: { createdAt: "desc" },
  });

  return (
    <main className="max-w-7xl mx-auto px-6 py-8">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-3xl font-bold">Products ({products.length})</h2>
        <Link href="/admin/products/new" className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-medium">
          + Add Product
        </Link>
      </div>

      <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-50 border-b">
            <tr className="text-left text-sm text-gray-600">
              <th className="px-4 py-3">Image</th>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3">Price</th>
              <th className="px-4 py-3">Stock</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {products.map((p) => (
              <tr key={p.id} className="border-b text-sm">
                <td className="px-4 py-3">
                  <div className="w-12 h-12 relative bg-gray-100 rounded overflow-hidden">
                    {p.imageUrl && <Image src={p.imageUrl} alt={p.name} fill className="object-cover" sizes="48px" />}
                  </div>
                </td>
                <td className="px-4 py-3 font-medium">{p.name}</td>
                <td className="px-4 py-3 text-gray-600">{p.category.name}</td>
                <td className="px-4 py-3">Rs. {p.price.toFixed(2)}</td>
                <td className={`px-4 py-3 ${p.stock < 10 ? "text-orange-600 font-medium" : ""}`}>{p.stock} {p.unit}</td>
                <td className="px-4 py-3">
                  <span className={`px-2 py-1 rounded-full text-xs ${p.isAvailable ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-600"}`}>
                    {p.isAvailable ? "Available" : "Hidden"}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <div className="flex gap-2">
                    <Link href={`/admin/products/${p.id}`} className="text-emerald-700 hover:underline text-sm">Edit</Link>
                    <DeleteProductButton id={p.id} />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </main>
  );
}
'@
Write-FileUtf8 "$PWD\src\app\admin\products\page.tsx" $adminProducts

$delBtn = @'
"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";

export default function DeleteProductButton({ id }: { id: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handleDelete() {
    if (!confirm("Delete this product? This cannot be undone.")) return;
    setLoading(true);
    const res = await fetch(`/api/admin/products/${id}`, { method: "DELETE" });
    setLoading(false);
    if (res.ok) router.refresh();
    else alert("Failed to delete (product may have orders linked).");
  }

  return (
    <button onClick={handleDelete} disabled={loading} className="text-red-600 hover:underline text-sm disabled:opacity-50">
      {loading ? "..." : "Delete"}
    </button>
  );
}
'@
Write-FileUtf8 "$PWD\src\components\DeleteProductButton.tsx" $delBtn

$newProduct = @'
import { prisma } from "@/lib/prisma";
import ProductForm from "@/components/ProductForm";

export default async function NewProductPage() {
  const categories = await prisma.category.findMany({ orderBy: { name: "asc" } });
  return (
    <main className="max-w-2xl mx-auto px-6 py-8">
      <h2 className="text-3xl font-bold mb-6">Add Product</h2>
      <ProductForm categories={categories} />
    </main>
  );
}
'@
Write-FileUtf8 "$PWD\src\app\admin\products\new\page.tsx" $newProduct

$editProduct = @'
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import ProductForm from "@/components/ProductForm";

type Params = Promise<{ id: string }>;

export default async function EditProductPage({ params }: { params: Params }) {
  const { id } = await params;
  const [product, categories] = await Promise.all([
    prisma.product.findUnique({ where: { id } }),
    prisma.category.findMany({ orderBy: { name: "asc" } }),
  ]);
  if (!product) notFound();

  return (
    <main className="max-w-2xl mx-auto px-6 py-8">
      <h2 className="text-3xl font-bold mb-6">Edit Product</h2>
      <ProductForm categories={categories} product={product} />
    </main>
  );
}
'@
Write-FileUtf8 "$PWD\src\app\admin\products\[id]\page.tsx" $editProduct

$productForm = @'
"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

type Category = { id: string; name: string };
type Product = {
  id: string; name: string; description: string | null;
  price: number; unit: string; stock: number;
  imageUrl: string | null; isAvailable: boolean; categoryId: string;
};

export default function ProductForm({ categories, product }: { categories: Category[]; product?: Product }) {
  const router = useRouter();
  const [form, setForm] = useState({
    name: product?.name ?? "",
    description: product?.description ?? "",
    price: product?.price.toString() ?? "",
    unit: product?.unit ?? "each",
    stock: product?.stock.toString() ?? "0",
    imageUrl: product?.imageUrl ?? "",
    categoryId: product?.categoryId ?? categories[0]?.id ?? "",
    isAvailable: product?.isAvailable ?? true,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true); setError("");
    const payload = {
      ...form,
      price: parseFloat(form.price),
      stock: parseInt(form.stock),
    };
    const res = await fetch(
      product ? `/api/admin/products/${product.id}` : "/api/admin/products",
      {
        method: product ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      }
    );
    setLoading(false);
    if (!res.ok) { setError("Failed to save"); return; }
    router.push("/admin/products");
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className="bg-white p-6 rounded-2xl shadow-sm border space-y-4">
      <div>
        <label className="block text-sm font-medium mb-1">Name</label>
        <input required value={form.name} onChange={e => setForm({...form, name: e.target.value})}
          className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none" />
      </div>
      <div>
        <label className="block text-sm font-medium mb-1">Description</label>
        <textarea value={form.description} onChange={e => setForm({...form, description: e.target.value})} rows={3}
          className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none" />
      </div>
      <div>
        <label className="block text-sm font-medium mb-1">Category</label>
        <select required value={form.categoryId} onChange={e => setForm({...form, categoryId: e.target.value})}
          className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none">
          {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </div>
      <div className="grid grid-cols-3 gap-3">
        <div>
          <label className="block text-sm font-medium mb-1">Price (Rs.)</label>
          <input required type="number" step="0.01" value={form.price} onChange={e => setForm({...form, price: e.target.value})}
            className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none" />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Unit</label>
          <input required value={form.unit} onChange={e => setForm({...form, unit: e.target.value})} placeholder="kg, each, pack"
            className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none" />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Stock</label>
          <input required type="number" value={form.stock} onChange={e => setForm({...form, stock: e.target.value})}
            className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none" />
        </div>
      </div>
      <div>
        <label className="block text-sm font-medium mb-1">Image URL</label>
        <input type="url" value={form.imageUrl} onChange={e => setForm({...form, imageUrl: e.target.value})} placeholder="https://..."
          className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none" />
      </div>
      <label className="flex items-center gap-2">
        <input type="checkbox" checked={form.isAvailable} onChange={e => setForm({...form, isAvailable: e.target.checked})} />
        <span className="text-sm">Available for purchase</span>
      </label>

      {error && <p className="text-red-600 text-sm">{error}</p>}
      <button type="submit" disabled={loading}
        className="w-full bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white py-3 rounded-lg font-medium">
        {loading ? "Saving..." : product ? "Update Product" : "Add Product"}
      </button>
    </form>
  );
}
'@
Write-FileUtf8 "$PWD\src\components\ProductForm.tsx" $productForm

$adminProductsApi = @'
import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

export async function POST(req: Request) {
  const session = await auth();
  if (!session || session.user.role !== "ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const data = await req.json();
  const product = await prisma.product.create({
    data: {
      name: data.name,
      description: data.description || null,
      price: data.price,
      unit: data.unit,
      stock: data.stock,
      imageUrl: data.imageUrl || null,
      isAvailable: data.isAvailable,
      categoryId: data.categoryId,
    },
  });
  return NextResponse.json(product);
}
'@
Write-FileUtf8 "$PWD\src\app\api\admin\products\route.ts" $adminProductsApi

$adminProductIdApi = @'
import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

type Params = Promise<{ id: string }>;

export async function PATCH(req: Request, { params }: { params: Params }) {
  const session = await auth();
  if (!session || session.user.role !== "ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { id } = await params;
  const data = await req.json();
  const updated = await prisma.product.update({
    where: { id },
    data: {
      name: data.name,
      description: data.description || null,
      price: data.price,
      unit: data.unit,
      stock: data.stock,
      imageUrl: data.imageUrl || null,
      isAvailable: data.isAvailable,
      categoryId: data.categoryId,
    },
  });
  return NextResponse.json(updated);
}

export async function DELETE(_req: Request, { params }: { params: Params }) {
  const session = await auth();
  if (!session || session.user.role !== "ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { id } = await params;
  try {
    await prisma.product.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch {
    await prisma.product.update({ where: { id }, data: { isAvailable: false } });
    return NextResponse.json({ success: true, hidden: true });
  }
}
'@
Write-FileUtf8 "$PWD\src\app\api\admin\products\[id]\route.ts" $adminProductIdApi

Write-Host "`n>>> Clearing cache..." -ForegroundColor Cyan
Remove-Item -Recurse -Force .next -ErrorAction SilentlyContinue

Write-Host "`n=========================================" -ForegroundColor Green
Write-Host "  SPRINT 3 PART A COMPLETE!" -ForegroundColor Green
Write-Host "=========================================" -ForegroundColor Green
Write-Host "`nRun: npm run dev" -ForegroundColor Yellow