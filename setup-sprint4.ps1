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

Write-Host "`n>>> Sprint 4: AI Budget Grocery Recommendation" -ForegroundColor Cyan

# ===== The AI recommendation engine =====
$aiEngine = @'
import { prisma } from "./prisma";
import { calculateDeliveryFee } from "./delivery";

// Per-person-per-week quantity heuristics (in the product's unit)
// These are tuned for typical Sri Lankan grocery shopping
const PER_PERSON_RULES: Record<string, { qty: number; priority: number }> = {
  // Grains (highest priority - staple)
  grains: { qty: 1.25, priority: 1 },     // 1.25 units per person (rice/flour)
  // Dairy
  dairy: { qty: 1, priority: 2 },         // 1 per person (milk/eggs)
  // Vegetables
  vegetables: { qty: 1, priority: 2 },    // 1 kg per person
  // Fruits
  fruits: { qty: 0.75, priority: 3 },     // 0.75 kg per person
  // Beverages
  beverages: { qty: 0.5, priority: 4 },   // 0.5 per person
  // Snacks (lowest priority - optional)
  snacks: { qty: 0.5, priority: 5 },      // 0.5 per person
};

// Keywords mapped to category slugs
const KEYWORD_CATEGORY_MAP: Record<string, string[]> = {
  vegetables: ["vegetable", "veggie", "veg", "tomato", "onion", "carrot", "potato", "leek", "leaf", "salad", "curry"],
  fruits: ["fruit", "apple", "banana", "orange", "mango", "papaya"],
  dairy: ["dairy", "milk", "egg", "yogurt", "yoghurt", "butter", "cheese"],
  grains: ["rice", "grain", "flour", "dhal", "dal", "lentil", "wheat", "noodle", "bread"],
  beverages: ["drink", "tea", "coffee", "beverage", "juice", "water", "soda", "cola"],
  snacks: ["snack", "biscuit", "cracker", "chocolate", "chip", "cookie", "sweet"],
};

export type AIInput = {
  budget: number;
  people: number;
  requirement: string;
  latitude: number | null;
  longitude: number | null;
};

export type AISuggestion = {
  productId: string;
  productName: string;
  imageUrl: string | null;
  unit: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
  categoryName: string;
};

export type AIResult = {
  suggestions: AISuggestion[];
  groceryBudget: number;
  groceryTotal: number;
  deliveryFee: number;
  distance: number;
  grandTotal: number;
  remainingBudget: number;
  message: string;
  categoriesDetected: string[];
  warnings: string[];
};

function detectCategories(requirement: string): string[] {
  const text = requirement.toLowerCase();
  const detected = new Set<string>();
  for (const [category, keywords] of Object.entries(KEYWORD_CATEGORY_MAP)) {
    for (const kw of keywords) {
      if (text.includes(kw)) {
        detected.add(category);
        break;
      }
    }
  }
  // If nothing detected, default to essentials
  if (detected.size === 0) {
    return ["grains", "vegetables", "dairy"];
  }
  return [...detected];
}

export async function generateRecommendation(input: AIInput): Promise<AIResult> {
  const warnings: string[] = [];

  // 1. Calculate delivery fee
  const { fee: deliveryFee, distance } = await calculateDeliveryFee(input.latitude, input.longitude);

  // 2. Calculate available grocery budget
  const groceryBudget = input.budget - deliveryFee;
  if (groceryBudget <= 0) {
    return {
      suggestions: [],
      groceryBudget: 0,
      groceryTotal: 0,
      deliveryFee,
      distance,
      grandTotal: deliveryFee,
      remainingBudget: 0,
      message: `Your budget (Rs. ${input.budget}) does not cover the delivery fee (Rs. ${deliveryFee}). Please increase your budget or select a closer delivery location.`,
      categoriesDetected: [],
      warnings: ["Budget too low for delivery"],
    };
  }

  // 3. Detect requested categories
  const detected = detectCategories(input.requirement);

  // 4. Load products grouped by category
  const allProducts = await prisma.product.findMany({
    where: { isAvailable: true, stock: { gt: 0 } },
    include: { category: true },
    orderBy: { price: "asc" },
  });

  // Group by category slug
  const byCategory: Record<string, typeof allProducts> = {};
  for (const p of allProducts) {
    const slug = p.category.slug;
    if (!byCategory[slug]) byCategory[slug] = [];
    byCategory[slug].push(p);
  }

  // 5. Build prioritized category list with rules
  type PlanItem = { category: string; priority: number; targetQty: number };
  const plan: PlanItem[] = [];
  for (const cat of detected) {
    const rule = PER_PERSON_RULES[cat];
    if (rule) {
      plan.push({
        category: cat,
        priority: rule.priority,
        targetQty: Math.max(1, Math.ceil(rule.qty * input.people)),
      });
    }
  }
  plan.sort((a, b) => a.priority - b.priority);

  // 6. Allocate budget to suggestions
  const suggestions: AISuggestion[] = [];
  let spent = 0;
  const missingCategories: string[] = [];

  for (const item of plan) {
    const products = byCategory[item.category] ?? [];
    if (products.length === 0) {
      missingCategories.push(item.category);
      continue;
    }

    // Try to add at least one product from the category
    // Prefer cheaper ones, but pick variety if possible
    const budgetForCategory = (groceryBudget - spent) * (1 / plan.length) * plan.length;
    let qtyPicked = 0;

    for (const p of products) {
      if (qtyPicked >= item.targetQty) break;
      const remainingQty = item.targetQty - qtyPicked;
      // How many of this product can we afford?
      const remaining = groceryBudget - spent;
      const maxAffordable = Math.floor(remaining / p.price);
      const stockLimit = p.stock;
      const want = Math.min(remainingQty, maxAffordable, stockLimit);
      if (want <= 0) continue;

      const lineTotal = want * p.price;
      suggestions.push({
        productId: p.id,
        productName: p.name,
        imageUrl: p.imageUrl,
        unit: p.unit,
        unitPrice: p.price,
        quantity: want,
        lineTotal,
        categoryName: p.category.name,
      });
      spent += lineTotal;
      qtyPicked += want;

      if (spent >= groceryBudget) break;
    }

    if (qtyPicked === 0 && products.length > 0) {
      warnings.push(`Could not afford any ${item.category} within remaining budget`);
    }

    if (spent >= groceryBudget) break;
  }

  // 7. Try to use leftover budget on cheapest available essentials
  const leftover = groceryBudget - spent;
  if (leftover > 50 && suggestions.length > 0) {
    // Add some extras from grains/vegetables/dairy that fit
    const fillCategories = ["grains", "vegetables", "dairy"];
    for (const slug of fillCategories) {
      if (leftover - (groceryBudget - spent) > 0) break;
      const products = byCategory[slug] ?? [];
      for (const p of products) {
        const existing = suggestions.find(s => s.productId === p.id);
        if (existing && existing.quantity >= p.stock) continue;
        const remaining = groceryBudget - spent;
        if (remaining < p.price) continue;
        if (existing) {
          existing.quantity += 1;
          existing.lineTotal = existing.quantity * existing.unitPrice;
          spent += p.price;
        }
        break;
      }
    }
  }

  if (missingCategories.length > 0) {
    warnings.push(`No products available for: ${missingCategories.join(", ")}`);
  }

  const grandTotal = spent + deliveryFee;
  const remainingBudget = input.budget - grandTotal;

  let message = "";
  if (suggestions.length === 0) {
    message = "Could not find any products matching your requirement within your budget.";
  } else {
    message = `Found ${suggestions.length} products for ${input.people} people across ${detected.length} categories.`;
  }

  return {
    suggestions,
    groceryBudget,
    groceryTotal: spent,
    deliveryFee,
    distance,
    grandTotal,
    remainingBudget,
    message,
    categoriesDetected: detected,
    warnings,
  };
}
'@
Write-FileUtf8 "$PWD\src\lib\ai-recommender.ts" $aiEngine

# ===== AI recommendation API =====
$aiApi = @'
import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { generateRecommendation } from "@/lib/ai-recommender";

export async function POST(req: Request) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await req.json();
  const { budget, people, requirement, latitude, longitude } = body;
  if (!budget || budget < 100 || !people || people < 1 || !requirement) {
    return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  }
  const result = await generateRecommendation({
    budget: Number(budget),
    people: Number(people),
    requirement: String(requirement),
    latitude: latitude ?? null,
    longitude: longitude ?? null,
  });
  return NextResponse.json(result);
}
'@
Write-FileUtf8 "$PWD\src\app\api\ai-recommend\route.ts" $aiApi

# ===== Add suggestions to cart API (bulk add) =====
$bulkAddApi = @'
import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

export async function POST(req: Request) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { items } = await req.json();
  if (!Array.isArray(items) || items.length === 0) {
    return NextResponse.json({ error: "No items" }, { status: 400 });
  }

  const customer = await prisma.customer.findUnique({ where: { userId: session.user.id } });
  if (!customer) return NextResponse.json({ error: "Customer not found" }, { status: 404 });

  let cart = await prisma.cart.findUnique({ where: { customerId: customer.id } });
  if (!cart) cart = await prisma.cart.create({ data: { customerId: customer.id } });

  for (const item of items as { productId: string; quantity: number }[]) {
    const existing = await prisma.cartItem.findUnique({
      where: { cartId_productId: { cartId: cart.id, productId: item.productId } },
    });
    if (existing) {
      await prisma.cartItem.update({
        where: { id: existing.id },
        data: { quantity: existing.quantity + item.quantity },
      });
    } else {
      await prisma.cartItem.create({
        data: { cartId: cart.id, productId: item.productId, quantity: item.quantity },
      });
    }
  }
  return NextResponse.json({ success: true, count: items.length });
}
'@
Write-FileUtf8 "$PWD\src\app\api\cart\bulk\route.ts" $bulkAddApi

# ===== AI Assistant page =====
$aiPage = @'
import AIAssistantForm from "@/components/AIAssistantForm";

export default function AIAssistantPage() {
  return (
    <main className="max-w-5xl mx-auto px-6 py-8">
      <div className="bg-gradient-to-r from-purple-600 to-emerald-600 rounded-2xl p-8 text-white mb-8">
        <h2 className="text-3xl font-bold mb-2">🤖 AI Budget Assistant</h2>
        <p className="text-purple-50">
          Tell us your budget and what you need — we&apos;ll suggest the best groceries that fit
        </p>
      </div>
      <AIAssistantForm />
    </main>
  );
}
'@
Write-FileUtf8 "$PWD\src\app\customer\ai-assistant\page.tsx" $aiPage

# ===== AI Assistant Form (the main UI) =====
$aiForm = @'
"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import MapPicker from "./MapPicker";

type Suggestion = {
  productId: string;
  productName: string;
  imageUrl: string | null;
  unit: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
  categoryName: string;
};

type Result = {
  suggestions: Suggestion[];
  groceryBudget: number;
  groceryTotal: number;
  deliveryFee: number;
  distance: number;
  grandTotal: number;
  remainingBudget: number;
  message: string;
  categoriesDetected: string[];
  warnings: string[];
};

export default function AIAssistantForm() {
  const router = useRouter();
  const [form, setForm] = useState({
    budget: "5000", people: "4",
    requirement: "rice, vegetables, dairy, fruits",
    latitude: 0, longitude: 0,
  });
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState("");
  const [adding, setAdding] = useState(false);
  const [added, setAdded] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(""); setResult(null);
    if (!form.latitude || !form.longitude) {
      setError("Please pin your delivery location on the map");
      return;
    }
    setLoading(true);
    const res = await fetch("/api/ai-recommend", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        budget: Number(form.budget),
        people: Number(form.people),
        requirement: form.requirement,
        latitude: form.latitude,
        longitude: form.longitude,
      }),
    });
    setLoading(false);
    if (!res.ok) { setError("Failed to generate recommendations"); return; }
    const data = await res.json();
    setResult(data);
  }

  async function addAllToCart() {
    if (!result) return;
    setAdding(true);
    const res = await fetch("/api/cart/bulk", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        items: result.suggestions.map(s => ({ productId: s.productId, quantity: s.quantity })),
      }),
    });
    setAdding(false);
    if (res.ok) {
      setAdded(true);
      setTimeout(() => router.push("/customer/cart"), 1200);
    }
  }

  return (
    <div className="space-y-6">
      <form onSubmit={submit} className="bg-white p-6 rounded-2xl shadow-sm border space-y-4">
        <h3 className="font-bold text-lg mb-2">Tell us about your shopping</h3>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-1">Total Budget (Rs.)</label>
            <input required type="number" min="100" value={form.budget} onChange={e => setForm({...form, budget: e.target.value})}
              className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none" />
            <p className="text-xs text-gray-500 mt-1">Includes delivery fee</p>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Number of People</label>
            <input required type="number" min="1" max="20" value={form.people} onChange={e => setForm({...form, people: e.target.value})}
              className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none" />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">Food Requirement</label>
          <textarea required rows={2} value={form.requirement} onChange={e => setForm({...form, requirement: e.target.value})}
            placeholder="e.g. rice, vegetables, dairy, snacks"
            className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none" />
          <p className="text-xs text-gray-500 mt-1">Mention categories or items you need (rice, vegetables, fruits, dairy, beverages, snacks)</p>
        </div>

        <div>
          <label className="block text-sm font-medium mb-2">Delivery Location</label>
          <MapPicker onChange={(lat, lng) => setForm(prev => ({ ...prev, latitude: lat, longitude: lng }))} />
        </div>

        {error && <p className="text-red-600 text-sm">{error}</p>}

        <button type="submit" disabled={loading}
          className="w-full bg-gradient-to-r from-purple-600 to-emerald-600 hover:opacity-90 disabled:opacity-50 text-white py-3 rounded-lg font-medium">
          {loading ? "Generating recommendations..." : "✨ Get AI Suggestions"}
        </button>
      </form>

      {result && (
        <div className="space-y-4">
          {/* Budget breakdown */}
          <div className="bg-white p-6 rounded-2xl shadow-sm border">
            <h3 className="font-bold text-lg mb-4">Budget Breakdown</h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
              <Stat label="Total Budget" value={`Rs. ${form.budget}`} />
              <Stat label="Delivery Fee" value={`Rs. ${result.deliveryFee.toFixed(0)}`} sub={`${result.distance} km`} />
              <Stat label="Grocery Budget" value={`Rs. ${result.groceryBudget.toFixed(0)}`} highlight />
              <Stat label="Spent on Items" value={`Rs. ${result.groceryTotal.toFixed(0)}`} />
            </div>
            {result.categoriesDetected.length > 0 && (
              <div className="mt-3 text-xs text-gray-500">
                Categories detected: {result.categoriesDetected.join(", ")}
              </div>
            )}
            {result.warnings.length > 0 && (
              <div className="mt-3 bg-yellow-50 p-3 rounded text-xs text-yellow-800">
                {result.warnings.map((w, i) => <p key={i}>⚠ {w}</p>)}
              </div>
            )}
          </div>

          {/* Suggested items */}
          {result.suggestions.length > 0 ? (
            <>
              <div className="bg-white p-6 rounded-2xl shadow-sm border">
                <h3 className="font-bold text-lg mb-4">Suggested Items ({result.suggestions.length})</h3>
                <div className="space-y-3">
                  {result.suggestions.map((s) => (
                    <div key={s.productId} className="flex gap-3 items-center border-b pb-3 last:border-0">
                      <div className="w-14 h-14 relative bg-gray-100 rounded-lg overflow-hidden shrink-0">
                        {s.imageUrl && <Image src={s.imageUrl} alt={s.productName} fill className="object-cover" sizes="56px" />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-sm">{s.productName}</p>
                        <p className="text-xs text-gray-500">{s.categoryName} · Rs. {s.unitPrice.toFixed(2)} per {s.unit}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-bold">{s.quantity} × {s.unit}</p>
                        <p className="text-xs text-emerald-700 font-medium">Rs. {s.lineTotal.toFixed(2)}</p>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="border-t mt-4 pt-4 space-y-1 text-sm">
                  <div className="flex justify-between"><span>Grocery Subtotal</span><span>Rs. {result.groceryTotal.toFixed(2)}</span></div>
                  <div className="flex justify-between"><span>Delivery Fee</span><span>Rs. {result.deliveryFee.toFixed(2)}</span></div>
                  <div className="flex justify-between font-bold text-base pt-2 border-t"><span>Grand Total</span><span>Rs. {result.grandTotal.toFixed(2)}</span></div>
                  <div className="flex justify-between text-xs text-gray-500">
                    <span>Remaining from your Rs. {form.budget} budget</span>
                    <span>Rs. {result.remainingBudget.toFixed(2)}</span>
                  </div>
                </div>
              </div>

              <button onClick={addAllToCart} disabled={adding || added}
                className="w-full bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white py-3 rounded-xl font-medium">
                {added ? "✓ Added! Redirecting to cart..." : adding ? "Adding..." : `Add all ${result.suggestions.length} items to cart`}
              </button>
            </>
          ) : (
            <div className="bg-white p-12 rounded-2xl shadow-sm border text-center">
              <p className="text-gray-500">{result.message}</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function Stat({ label, value, sub, highlight }: { label: string; value: string; sub?: string; highlight?: boolean }) {
  return (
    <div className={`p-3 rounded-lg ${highlight ? "bg-emerald-50 border border-emerald-200" : "bg-gray-50"}`}>
      <p className="text-xs text-gray-500">{label}</p>
      <p className={`font-bold ${highlight ? "text-emerald-700" : "text-gray-900"}`}>{value}</p>
      {sub && <p className="text-xs text-gray-400">{sub}</p>}
    </div>
  );
}
'@
Write-FileUtf8 "$PWD\src\components\AIAssistantForm.tsx" $aiForm

# ===== Update CustomerNav with AI Assistant link =====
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
          <Link href="/customer/ai-assistant" className="text-purple-700 hover:text-purple-900 font-medium">
            🤖 AI Assistant
          </Link>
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

# ===== Update customer dashboard to feature the AI assistant =====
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
      <div className="bg-gradient-to-r from-emerald-600 to-green-500 rounded-2xl p-8 text-white mb-6">
        <h2 className="text-3xl font-bold mb-2">Welcome, {session?.user.name}!</h2>
        <p className="text-emerald-50">Fresh groceries delivered to your door</p>
        <Link href="/customer/products" className="inline-block mt-4 px-6 py-2 bg-white text-emerald-700 rounded-lg font-medium hover:bg-emerald-50">
          Browse all products
        </Link>
      </div>

      <Link href="/customer/ai-assistant" className="block bg-gradient-to-r from-purple-600 to-pink-500 rounded-2xl p-6 text-white mb-8 hover:opacity-90 transition">
        <div className="flex justify-between items-center">
          <div>
            <h3 className="text-2xl font-bold mb-1">🤖 Try AI Budget Assistant</h3>
            <p className="text-purple-50">Get smart grocery suggestions that fit your budget</p>
          </div>
          <span className="text-3xl">→</span>
        </div>
      </Link>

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

Write-Host "`n>>> Clearing cache..." -ForegroundColor Cyan
Remove-Item -Recurse -Force .next -ErrorAction SilentlyContinue

Write-Host "`n=========================================" -ForegroundColor Green
Write-Host "  SPRINT 4 COMPLETE!" -ForegroundColor Green
Write-Host "  ALL 4 SPRINTS DONE!" -ForegroundColor Green
Write-Host "=========================================" -ForegroundColor Green
Write-Host "`nRun: npm run dev" -ForegroundColor Yellow
Write-Host "`nTest AI Assistant:" -ForegroundColor Cyan
Write-Host "  1. Log in as customer" -ForegroundColor White
Write-Host "  2. Click 'AI Assistant' in nav" -ForegroundColor White
Write-Host "  3. Budget: 5000, People: 4, Requirement: 'rice, dairy, vegetables'" -ForegroundColor White
Write-Host "  4. Pin location on map" -ForegroundColor White
Write-Host "  5. Click 'Get AI Suggestions'" -ForegroundColor White
Write-Host "  6. See budget breakdown + suggested items" -ForegroundColor White
Write-Host "  7. Click 'Add all to cart' to checkout" -ForegroundColor White