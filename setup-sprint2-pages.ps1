# =============================================================
# Sprint 2 Part B: Pages and API routes
# Run from inside the smart-grocery folder after Part A
# =============================================================

$ErrorActionPreference = "Stop"

if (-not (Test-Path "package.json")) {
    Write-Host "ERROR: Run this from inside smart-grocery folder!" -ForegroundColor Red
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

Write-Host "`n>>> Configuring Next.js for Unsplash images..." -ForegroundColor Cyan
$nextConfig = @'
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "images.unsplash.com" },
    ],
  },
};

export default nextConfig;
'@
Write-FileUtf8 "$PWD\next.config.ts" $nextConfig
Write-Host "Wrote next.config.ts" -ForegroundColor Green

Write-Host ">>> Creating folders..." -ForegroundColor Cyan
$folders = @(
    "src\app\customer\products",
    "src\app\customer\products\[id]",
    "src\app\customer\cart",
    "src\app\customer\checkout",
    "src\app\customer\orders",
    "src\app\customer\orders\success",
    "src\app\api\cart",
    "src\app\api\cart\items",
    "src\app\api\cart\items\[id]",
    "src\app\api\orders",
    "src\components"
)
foreach ($f in $folders) {
    [System.IO.Directory]::CreateDirectory("$PWD\$f") | Out-Null
}

# ===== Cart context (client component for cart count) =====
Write-Host ">>> Writing CartContext..." -ForegroundColor Cyan
$cartCtx = @'
"use client";
import { createContext, useContext, useEffect, useState, ReactNode } from "react";

type CartContextType = {
  count: number;
  refresh: () => Promise<void>;
};

const CartContext = createContext<CartContextType>({ count: 0, refresh: async () => {} });

export function CartProvider({ children }: { children: ReactNode }) {
  const [count, setCount] = useState(0);

  const refresh = async () => {
    try {
      const res = await fetch("/api/cart");
      if (res.ok) {
        const data = await res.json();
        const total = data.items?.reduce((s: number, i: { quantity: number }) => s + i.quantity, 0) ?? 0;
        setCount(total);
      }
    } catch {}
  };

  useEffect(() => { refresh(); }, []);

  return <CartContext.Provider value={{ count, refresh }}>{children}</CartContext.Provider>;
}

export const useCart = () => useContext(CartContext);
'@
Write-FileUtf8 "$PWD\src\components\CartContext.tsx" $cartCtx

# ===== Customer Navbar =====
Write-Host ">>> Writing CustomerNav..." -ForegroundColor Cyan
$nav = @'
"use client";
import Link from "next/link";
import { useCart } from "./CartContext";
import { signOut } from "next-auth/react";

export default function CustomerNav({ userName }: { userName: string }) {
  const { count } = useCart();
  return (
    <nav className="bg-white border-b sticky top-0 z-10">
      <div className="max-w-6xl mx-auto px-6 py-3 flex justify-between items-center">
        <Link href="/customer" className="text-xl font-bold text-emerald-700">
          Smart Grocery
        </Link>
        <div className="flex items-center gap-6">
          <Link href="/customer/products" className="text-gray-700 hover:text-emerald-700">Browse</Link>
          <Link href="/customer/orders" className="text-gray-700 hover:text-emerald-700">My Orders</Link>
          <Link href="/customer/cart" className="relative text-gray-700 hover:text-emerald-700">
            Cart
            {count > 0 && (
              <span className="absolute -top-2 -right-3 bg-emerald-600 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">{count}</span>
            )}
          </Link>
          <span className="text-sm text-gray-500">Hi, {userName}</span>
          <button onClick={() => signOut({ callbackUrl: "/login" })} className="text-sm text-red-600 hover:underline">
            Sign out
          </button>
        </div>
      </div>
    </nav>
  );
}
'@
Write-FileUtf8 "$PWD\src\components\CustomerNav.tsx" $nav

# ===== Customer layout (wraps all /customer pages) =====
Write-Host ">>> Writing customer layout..." -ForegroundColor Cyan
$layout = @'
import { auth } from "@/auth";
import CustomerNav from "@/components/CustomerNav";
import { CartProvider } from "@/components/CartContext";

export default async function CustomerLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  return (
    <CartProvider>
      <div className="min-h-screen bg-gray-50">
        <CustomerNav userName={session?.user.name ?? ""} />
        {children}
      </div>
    </CartProvider>
  );
}
'@
Write-FileUtf8 "$PWD\src\app\customer\layout.tsx" $layout

# ===== Customer dashboard (updated) =====
Write-Host ">>> Updating customer dashboard..." -ForegroundColor Cyan
$dash = @'
import Link from "next/link";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

export default async function CustomerDashboard() {
  const session = await auth();
  const categories = await prisma.category.findMany({
    include: { _count: { select: { products: true } } },
  });

  return (
    <main className="max-w-6xl mx-auto px-6 py-10">
      <div className="bg-gradient-to-r from-emerald-600 to-green-500 rounded-2xl p-8 text-white mb-8">
        <h2 className="text-3xl font-bold mb-2">Welcome, {session?.user.name}!</h2>
        <p className="text-emerald-50">Fresh groceries delivered to your door</p>
        <Link href="/customer/products" className="inline-block mt-4 px-6 py-2 bg-white text-emerald-700 rounded-lg font-medium hover:bg-emerald-50">
          Browse all products
        </Link>
      </div>

      <h3 className="text-2xl font-bold mb-4">Shop by Category</h3>
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        {categories.map((cat) => (
          <Link key={cat.id} href={`/customer/products?category=${cat.slug}`}
            className="bg-white p-6 rounded-xl shadow-sm border hover:shadow-md transition flex items-center gap-4">
            <span className="text-4xl">{cat.icon}</span>
            <div>
              <h4 className="font-semibold text-lg">{cat.name}</h4>
              <p className="text-sm text-gray-500">{cat._count.products} items</p>
            </div>
          </Link>
        ))}
      </div>
    </main>
  );
}
'@
Write-FileUtf8 "$PWD\src\app\customer\page.tsx" $dash

# ===== Products listing page =====
Write-Host ">>> Writing products page..." -ForegroundColor Cyan
$products = @'
import Link from "next/link";
import Image from "next/image";
import { prisma } from "@/lib/prisma";

type SearchParams = Promise<{ category?: string; q?: string }>;

export default async function ProductsPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const categorySlug = params.category;
  const search = params.q?.trim();

  const categories = await prisma.category.findMany({ orderBy: { name: "asc" } });

  const products = await prisma.product.findMany({
    where: {
      isAvailable: true,
      ...(categorySlug ? { category: { slug: categorySlug } } : {}),
      ...(search ? { name: { contains: search } } : {}),
    },
    include: { category: true },
    orderBy: { name: "asc" },
  });

  return (
    <main className="max-w-6xl mx-auto px-6 py-8">
      <div className="flex flex-col md:flex-row gap-6">
        {/* Sidebar */}
        <aside className="md:w-56 shrink-0">
          <h3 className="font-bold mb-3">Categories</h3>
          <div className="space-y-1">
            <Link href="/customer/products" className={`block px-3 py-2 rounded-lg ${!categorySlug ? "bg-emerald-100 text-emerald-700 font-medium" : "hover:bg-gray-100"}`}>
              All Products
            </Link>
            {categories.map((cat) => (
              <Link key={cat.id} href={`/customer/products?category=${cat.slug}`}
                className={`block px-3 py-2 rounded-lg ${categorySlug === cat.slug ? "bg-emerald-100 text-emerald-700 font-medium" : "hover:bg-gray-100"}`}>
                {cat.icon} {cat.name}
              </Link>
            ))}
          </div>
        </aside>

        {/* Main */}
        <div className="flex-1">
          <form className="mb-6">
            <input
              name="q"
              defaultValue={search ?? ""}
              placeholder="Search products..."
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none"
            />
            {categorySlug && <input type="hidden" name="category" value={categorySlug} />}
          </form>

          <h2 className="text-2xl font-bold mb-4">
            {search ? `Search: "${search}"` : categorySlug ? categories.find(c => c.slug === categorySlug)?.name : "All Products"}
            <span className="text-sm font-normal text-gray-500 ml-2">({products.length} items)</span>
          </h2>

          {products.length === 0 ? (
            <p className="text-gray-500">No products found.</p>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              {products.map((p) => (
                <Link key={p.id} href={`/customer/products/${p.id}`} className="bg-white rounded-xl shadow-sm border hover:shadow-md transition overflow-hidden">
                  <div className="aspect-square relative bg-gray-100">
                    {p.imageUrl && (
                      <Image src={p.imageUrl} alt={p.name} fill className="object-cover" sizes="200px" />
                    )}
                  </div>
                  <div className="p-3">
                    <h3 className="font-semibold text-sm mb-1 line-clamp-1">{p.name}</h3>
                    <p className="text-xs text-gray-500 mb-2">per {p.unit}</p>
                    <p className="text-emerald-700 font-bold">Rs. {p.price.toFixed(2)}</p>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
'@
Write-FileUtf8 "$PWD\src\app\customer\products\page.tsx" $products

# ===== Product detail page =====
Write-Host ">>> Writing product detail page..." -ForegroundColor Cyan
$detail = @'
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import AddToCartButton from "@/components/AddToCartButton";

type Params = Promise<{ id: string }>;

export default async function ProductDetail({ params }: { params: Params }) {
  const { id } = await params;
  const product = await prisma.product.findUnique({
    where: { id },
    include: { category: true },
  });
  if (!product) notFound();

  return (
    <main className="max-w-4xl mx-auto px-6 py-8">
      <Link href="/customer/products" className="text-emerald-700 hover:underline mb-4 inline-block">
        ← Back to products
      </Link>
      <div className="bg-white rounded-2xl shadow-sm border overflow-hidden grid md:grid-cols-2 gap-0">
        <div className="aspect-square relative bg-gray-100">
          {product.imageUrl && <Image src={product.imageUrl} alt={product.name} fill className="object-cover" sizes="500px" />}
        </div>
        <div className="p-8">
          <p className="text-sm text-emerald-700 mb-2">{product.category.name}</p>
          <h1 className="text-3xl font-bold mb-2">{product.name}</h1>
          <p className="text-gray-600 mb-4">{product.description}</p>
          <p className="text-3xl font-bold text-emerald-700 mb-1">Rs. {product.price.toFixed(2)}</p>
          <p className="text-sm text-gray-500 mb-6">per {product.unit}</p>
          <p className={`text-sm mb-6 ${product.stock > 0 ? "text-green-600" : "text-red-600"}`}>
            {product.stock > 0 ? `In stock (${product.stock} ${product.unit})` : "Out of stock"}
          </p>
          <AddToCartButton productId={product.id} disabled={product.stock === 0} />
        </div>
      </div>
    </main>
  );
}
'@
Write-FileUtf8 "$PWD\src\app\customer\products\[id]\page.tsx" $detail

# ===== Add to cart button (client) =====
Write-Host ">>> Writing AddToCartButton..." -ForegroundColor Cyan
$addBtn = @'
"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useCart } from "./CartContext";

export default function AddToCartButton({ productId, disabled }: { productId: string; disabled?: boolean }) {
  const router = useRouter();
  const { refresh } = useCart();
  const [loading, setLoading] = useState(false);
  const [added, setAdded] = useState(false);

  async function handleAdd() {
    setLoading(true);
    const res = await fetch("/api/cart/items", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ productId, quantity: 1 }),
    });
    setLoading(false);
    if (res.ok) {
      setAdded(true);
      await refresh();
      setTimeout(() => setAdded(false), 1500);
    }
  }

  return (
    <div className="flex gap-3">
      <button onClick={handleAdd} disabled={disabled || loading}
        className="flex-1 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white py-3 rounded-lg font-medium">
        {loading ? "Adding..." : added ? "✓ Added!" : "Add to Cart"}
      </button>
      <button onClick={() => router.push("/customer/cart")}
        className="px-6 py-3 border border-emerald-600 text-emerald-700 rounded-lg font-medium hover:bg-emerald-50">
        View Cart
      </button>
    </div>
  );
}
'@
Write-FileUtf8 "$PWD\src\components\AddToCartButton.tsx" $addBtn

# ===== Cart page =====
Write-Host ">>> Writing cart page..." -ForegroundColor Cyan
$cartPage = @'
import Link from "next/link";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import CartItemRow from "@/components/CartItemRow";

const DELIVERY_FEE = 250;

export default async function CartPage() {
  const session = await auth();
  if (!session) redirect("/login");

  const customer = await prisma.customer.findUnique({
    where: { userId: session.user.id },
    include: {
      carts: {
        include: { items: { include: { product: true } } },
      },
    },
  });

  const cart = customer?.carts[0];
  const items = cart?.items ?? [];
  const subtotal = items.reduce((s, i) => s + i.product.price * i.quantity, 0);
  const total = subtotal + (items.length > 0 ? DELIVERY_FEE : 0);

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
                id: item.id,
                quantity: item.quantity,
                product: {
                  id: item.product.id,
                  name: item.product.name,
                  price: item.product.price,
                  unit: item.product.unit,
                  imageUrl: item.product.imageUrl,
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
              <div className="flex justify-between text-sm">
                <span>Delivery Fee</span><span>Rs. {DELIVERY_FEE.toFixed(2)}</span>
              </div>
              <div className="border-t pt-2 flex justify-between font-bold">
                <span>Total</span><span>Rs. {total.toFixed(2)}</span>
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

# ===== Cart item row (client) =====
Write-Host ">>> Writing CartItemRow..." -ForegroundColor Cyan
$cartRow = @'
"use client";
import Image from "next/image";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useCart } from "./CartContext";

type Item = {
  id: string;
  quantity: number;
  product: { id: string; name: string; price: number; unit: string; imageUrl: string | null };
};

export default function CartItemRow({ item }: { item: Item }) {
  const router = useRouter();
  const { refresh } = useCart();
  const [qty, setQty] = useState(item.quantity);
  const [loading, setLoading] = useState(false);

  async function update(newQty: number) {
    if (newQty < 1) return;
    setLoading(true);
    setQty(newQty);
    await fetch(`/api/cart/items/${item.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ quantity: newQty }),
    });
    await refresh();
    setLoading(false);
    router.refresh();
  }

  async function remove() {
    setLoading(true);
    await fetch(`/api/cart/items/${item.id}`, { method: "DELETE" });
    await refresh();
    router.refresh();
  }

  return (
    <div className="bg-white p-4 rounded-xl shadow-sm border flex gap-4 items-center">
      <div className="w-20 h-20 relative bg-gray-100 rounded-lg overflow-hidden shrink-0">
        {item.product.imageUrl && <Image src={item.product.imageUrl} alt={item.product.name} fill className="object-cover" sizes="80px" />}
      </div>
      <div className="flex-1 min-w-0">
        <h4 className="font-semibold">{item.product.name}</h4>
        <p className="text-sm text-gray-500">Rs. {item.product.price.toFixed(2)} per {item.product.unit}</p>
      </div>
      <div className="flex items-center gap-2">
        <button onClick={() => update(qty - 1)} disabled={loading || qty <= 1} className="w-8 h-8 border rounded hover:bg-gray-50 disabled:opacity-50">−</button>
        <span className="w-8 text-center">{qty}</span>
        <button onClick={() => update(qty + 1)} disabled={loading} className="w-8 h-8 border rounded hover:bg-gray-50 disabled:opacity-50">+</button>
      </div>
      <div className="text-right w-24">
        <p className="font-bold">Rs. {(item.product.price * qty).toFixed(2)}</p>
        <button onClick={remove} disabled={loading} className="text-xs text-red-600 hover:underline">Remove</button>
      </div>
    </div>
  );
}
'@
Write-FileUtf8 "$PWD\src\components\CartItemRow.tsx" $cartRow

# ===== Checkout page =====
Write-Host ">>> Writing checkout page..." -ForegroundColor Cyan
$checkout = @'
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import CheckoutForm from "@/components/CheckoutForm";

const DELIVERY_FEE = 250;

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
  const total = subtotal + DELIVERY_FEE;

  return (
    <main className="max-w-4xl mx-auto px-6 py-8">
      <h1 className="text-3xl font-bold mb-6">Checkout</h1>
      <div className="grid md:grid-cols-3 gap-6">
        <div className="md:col-span-2">
          <CheckoutForm defaultName={session.user.name} />
        </div>
        <div className="bg-white p-6 rounded-2xl shadow-sm border h-fit">
          <h3 className="font-bold text-lg mb-4">Order Summary</h3>
          <div className="space-y-2 text-sm mb-4">
            {items.map((i) => (
              <div key={i.id} className="flex justify-between">
                <span className="truncate">{i.product.name} × {i.quantity}</span>
                <span>Rs. {(i.product.price * i.quantity).toFixed(2)}</span>
              </div>
            ))}
          </div>
          <div className="border-t pt-3 space-y-2 text-sm">
            <div className="flex justify-between"><span>Subtotal</span><span>Rs. {subtotal.toFixed(2)}</span></div>
            <div className="flex justify-between"><span>Delivery</span><span>Rs. {DELIVERY_FEE.toFixed(2)}</span></div>
            <div className="flex justify-between font-bold pt-2 border-t"><span>Total</span><span>Rs. {total.toFixed(2)}</span></div>
          </div>
        </div>
      </div>
    </main>
  );
}
'@
Write-FileUtf8 "$PWD\src\app\customer\checkout\page.tsx" $checkout

# ===== Checkout form (client) =====
Write-Host ">>> Writing CheckoutForm..." -ForegroundColor Cyan
$checkoutForm = @'
"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function CheckoutForm({ defaultName }: { defaultName: string }) {
  const router = useRouter();
  const [form, setForm] = useState({
    fullName: defaultName, phone: "", addressLine: "", city: "", postalCode: "", paymentMethod: "COD",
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
              <p className="text-sm text-gray-500">Coming soon (Sprint 3 integration)</p>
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

# ===== Orders list =====
Write-Host ">>> Writing orders page..." -ForegroundColor Cyan
$ordersPage = @'
import Link from "next/link";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";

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
            <div key={o.id} className="bg-white p-6 rounded-xl shadow-sm border">
              <div className="flex justify-between items-start mb-3">
                <div>
                  <p className="font-bold">Order #{o.orderNumber}</p>
                  <p className="text-sm text-gray-500">{new Date(o.createdAt).toLocaleString()}</p>
                </div>
                <span className="px-3 py-1 bg-emerald-100 text-emerald-700 rounded-full text-xs font-medium">{o.status}</span>
              </div>
              <div className="text-sm text-gray-600 mb-3">
                {o.items.length} item(s) · {o.paymentMethod === "COD" ? "Cash on Delivery" : "Online Payment"}
              </div>
              <div className="flex justify-between items-center pt-3 border-t">
                <p className="text-sm">Total</p>
                <p className="font-bold text-emerald-700">Rs. {o.total.toFixed(2)}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </main>
  );
}
'@
Write-FileUtf8 "$PWD\src\app\customer\orders\page.tsx" $ordersPage

# ===== Order success page =====
Write-Host ">>> Writing success page..." -ForegroundColor Cyan
$success = @'
import Link from "next/link";

type SearchParams = Promise<{ orderNumber?: string }>;

export default async function OrderSuccess({ searchParams }: { searchParams: SearchParams }) {
  const { orderNumber } = await searchParams;
  return (
    <main className="max-w-2xl mx-auto px-6 py-16 text-center">
      <div className="bg-white p-12 rounded-2xl shadow-sm border">
        <div className="w-20 h-20 mx-auto bg-emerald-100 rounded-full flex items-center justify-center mb-4">
          <svg className="w-10 h-10 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7"/>
          </svg>
        </div>
        <h1 className="text-3xl font-bold mb-2">Order Placed!</h1>
        <p className="text-gray-600 mb-2">Thank you for your order</p>
        {orderNumber && <p className="font-mono text-sm text-gray-500 mb-6">Order #{orderNumber}</p>}
        <div className="flex gap-3 justify-center">
          <Link href="/customer/orders" className="px-6 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700">View Orders</Link>
          <Link href="/customer/products" className="px-6 py-2 border border-emerald-600 text-emerald-700 rounded-lg hover:bg-emerald-50">Keep Shopping</Link>
        </div>
      </div>
    </main>
  );
}
'@
Write-FileUtf8 "$PWD\src\app\customer\orders\success\page.tsx" $success

# ===== API: GET /api/cart =====
Write-Host ">>> Writing cart API..." -ForegroundColor Cyan
$cartApi = @'
import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const customer = await prisma.customer.findUnique({
    where: { userId: session.user.id },
    include: { carts: { include: { items: { include: { product: true } } } } },
  });

  const cart = customer?.carts[0];
  return NextResponse.json({ items: cart?.items ?? [] });
}
'@
Write-FileUtf8 "$PWD\src\app\api\cart\route.ts" $cartApi

# ===== API: POST /api/cart/items =====
Write-Host ">>> Writing cart items API..." -ForegroundColor Cyan
$cartItemsApi = @'
import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

export async function POST(req: Request) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { productId, quantity } = await req.json();

  const customer = await prisma.customer.findUnique({ where: { userId: session.user.id } });
  if (!customer) return NextResponse.json({ error: "Customer not found" }, { status: 404 });

  // Get or create cart
  let cart = await prisma.cart.findUnique({ where: { customerId: customer.id } });
  if (!cart) {
    cart = await prisma.cart.create({ data: { customerId: customer.id } });
  }

  // Upsert item
  const existing = await prisma.cartItem.findUnique({
    where: { cartId_productId: { cartId: cart.id, productId } },
  });
  if (existing) {
    await prisma.cartItem.update({
      where: { id: existing.id },
      data: { quantity: existing.quantity + (quantity ?? 1) },
    });
  } else {
    await prisma.cartItem.create({
      data: { cartId: cart.id, productId, quantity: quantity ?? 1 },
    });
  }

  return NextResponse.json({ success: true });
}
'@
Write-FileUtf8 "$PWD\src\app\api\cart\items\route.ts" $cartItemsApi

# ===== API: PATCH/DELETE /api/cart/items/[id] =====
Write-Host ">>> Writing cart item id API..." -ForegroundColor Cyan
$cartItemIdApi = @'
import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

type Params = Promise<{ id: string }>;

export async function PATCH(req: Request, { params }: { params: Params }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  const { quantity } = await req.json();
  if (quantity < 1) return NextResponse.json({ error: "Invalid quantity" }, { status: 400 });
  await prisma.cartItem.update({ where: { id }, data: { quantity } });
  return NextResponse.json({ success: true });
}

export async function DELETE(_req: Request, { params }: { params: Params }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  await prisma.cartItem.delete({ where: { id } });
  return NextResponse.json({ success: true });
}
'@
Write-FileUtf8 "$PWD\src\app\api\cart\items\[id]\route.ts" $cartItemIdApi

# ===== API: POST /api/orders =====
Write-Host ">>> Writing orders API..." -ForegroundColor Cyan
$ordersApi = @'
import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

const DELIVERY_FEE = 250;

export async function POST(req: Request) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const { fullName, phone, addressLine, city, postalCode, paymentMethod } = body;

  const customer = await prisma.customer.findUnique({
    where: { userId: session.user.id },
    include: { carts: { include: { items: { include: { product: true } } } } },
  });
  if (!customer) return NextResponse.json({ error: "Customer not found" }, { status: 404 });

  const cart = customer.carts[0];
  if (!cart || cart.items.length === 0) {
    return NextResponse.json({ error: "Cart is empty" }, { status: 400 });
  }

  const subtotal = cart.items.reduce((s, i) => s + i.product.price * i.quantity, 0);
  const total = subtotal + DELIVERY_FEE;

  // Create address
  const address = await prisma.address.create({
    data: {
      customerId: customer.id,
      fullName, phone, addressLine, city,
      postalCode: postalCode || null,
    },
  });

  // Generate order number
  const orderNumber = "ORD" + Date.now().toString().slice(-8);

  // Create order
  const order = await prisma.order.create({
    data: {
      orderNumber,
      customerId: customer.id,
      addressId: address.id,
      subtotal,
      deliveryFee: DELIVERY_FEE,
      total,
      paymentMethod,
      status: "PENDING",
      items: {
        create: cart.items.map((i) => ({
          productId: i.product.id,
          quantity: i.quantity,
          price: i.product.price,
        })),
      },
    },
  });

  // Clear cart
  await prisma.cartItem.deleteMany({ where: { cartId: cart.id } });

  return NextResponse.json({ orderNumber: order.orderNumber, id: order.id });
}
'@
Write-FileUtf8 "$PWD\src\app\api\orders\route.ts" $ordersApi

# ===== Clear .next cache =====
Write-Host "`n>>> Clearing Next.js cache..." -ForegroundColor Cyan
Remove-Item -Recurse -Force .next -ErrorAction SilentlyContinue

Write-Host "`n============================================" -ForegroundColor Green
Write-Host "  SPRINT 2 PART B COMPLETE!" -ForegroundColor Green
Write-Host "============================================" -ForegroundColor Green
Write-Host "`nNow run: npm run dev" -ForegroundColor Yellow
Write-Host "Then visit http://localhost:3000" -ForegroundColor Yellow
Write-Host "`nLog in as a customer and try:" -ForegroundColor Cyan
Write-Host "  1. Browse categories on the dashboard" -ForegroundColor White
Write-Host "  2. Click a category > see products" -ForegroundColor White
Write-Host "  3. Click a product > add to cart" -ForegroundColor White
Write-Host "  4. View cart, change quantity, checkout" -ForegroundColor White
Write-Host "  5. Place an order with Cash on Delivery" -ForegroundColor White
Write-Host "  6. View My Orders" -ForegroundColor White
