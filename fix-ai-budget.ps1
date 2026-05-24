$ErrorActionPreference = "Stop"

function Write-FileUtf8 {
    param([string]$Path, [string]$Content)
    $dir = Split-Path -Parent $Path
    if ($dir -and -not (Test-Path -LiteralPath $dir)) {
        [System.IO.Directory]::CreateDirectory($dir) | Out-Null
    }
    [System.IO.File]::WriteAllText($Path, $Content)
}

Write-Host "`n>>> Fixing AI budget utilization..." -ForegroundColor Cyan

$aiEngine = @'
import { prisma } from "./prisma";
import { calculateDeliveryFee } from "./delivery";

// Per-person-per-week minimum quantity heuristics
const PER_PERSON_RULES: Record<string, { qty: number; priority: number }> = {
  grains: { qty: 1.25, priority: 1 },
  dairy: { qty: 1, priority: 2 },
  vegetables: { qty: 1, priority: 2 },
  fruits: { qty: 0.75, priority: 3 },
  beverages: { qty: 0.5, priority: 4 },
  snacks: { qty: 0.5, priority: 5 },
};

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
  if (detected.size === 0) {
    return ["grains", "vegetables", "dairy"];
  }
  return [...detected];
}

type ProductLite = {
  id: string;
  name: string;
  price: number;
  unit: string;
  stock: number;
  imageUrl: string | null;
  categoryName: string;
};

// Helper: try to add one unit of a product to suggestions, respecting budget and stock
function tryAddOne(
  product: ProductLite,
  suggestions: AISuggestion[],
  spent: number,
  budget: number,
): { added: boolean; newSpent: number } {
  const existing = suggestions.find(s => s.productId === product.id);
  const currentQty = existing?.quantity ?? 0;
  if (currentQty >= product.stock) return { added: false, newSpent: spent };
  if (spent + product.price > budget) return { added: false, newSpent: spent };

  if (existing) {
    existing.quantity += 1;
    existing.lineTotal = existing.quantity * existing.unitPrice;
  } else {
    suggestions.push({
      productId: product.id,
      productName: product.name,
      imageUrl: product.imageUrl,
      unit: product.unit,
      unitPrice: product.price,
      quantity: 1,
      lineTotal: product.price,
      categoryName: product.categoryName,
    });
  }
  return { added: true, newSpent: spent + product.price };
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

  const byCategory: Record<string, ProductLite[]> = {};
  for (const p of allProducts) {
    const slug = p.category.slug;
    if (!byCategory[slug]) byCategory[slug] = [];
    byCategory[slug].push({
      id: p.id,
      name: p.name,
      price: p.price,
      unit: p.unit,
      stock: p.stock,
      imageUrl: p.imageUrl,
      categoryName: p.category.name,
    });
  }

  const suggestions: AISuggestion[] = [];
  let spent = 0;
  const missingCategories: string[] = [];

  // ===== PHASE 1: Try to meet per-person target for each requested category =====
  // Priority order: essentials first
  const plan = detected
    .filter(cat => PER_PERSON_RULES[cat])
    .map(cat => ({
      category: cat,
      priority: PER_PERSON_RULES[cat].priority,
      targetQty: Math.max(1, Math.ceil(PER_PERSON_RULES[cat].qty * input.people)),
    }))
    .sort((a, b) => a.priority - b.priority);

  for (const item of plan) {
    const products = byCategory[item.category] ?? [];
    if (products.length === 0) {
      missingCategories.push(item.category);
      continue;
    }

    let qtyForCategory = 0;
    // Greedy: use cheapest products first to meet target
    for (const p of products) {
      if (qtyForCategory >= item.targetQty) break;
      while (qtyForCategory < item.targetQty) {
        const result = tryAddOne(p, suggestions, spent, groceryBudget);
        if (!result.added) break;
        spent = result.newSpent;
        qtyForCategory++;
      }
    }

    if (qtyForCategory === 0) {
      warnings.push(`Could not afford any ${item.category} within remaining budget`);
    }
  }

  // ===== PHASE 2: Use remaining budget on requested categories =====
  // Round-robin through detected categories, adding more variety until budget is mostly used
  const minRemainingToContinue = 50; // Rs. 50 — stop when too little left
  let madeProgress = true;
  let iterations = 0;
  const maxIterations = 100; // safety guard

  while (madeProgress && (groceryBudget - spent) >= minRemainingToContinue && iterations < maxIterations) {
    madeProgress = false;
    iterations++;

    for (const cat of detected) {
      const products = byCategory[cat] ?? [];
      if (products.length === 0) continue;

      // Find the next affordable product in this category (prefer variety: try unpicked first)
      const remaining = groceryBudget - spent;

      // First try a product we haven't picked yet
      const unpicked = products.find(p =>
        !suggestions.find(s => s.productId === p.id) && p.price <= remaining && p.stock > 0
      );

      let added = false;
      if (unpicked) {
        const r = tryAddOne(unpicked, suggestions, spent, groceryBudget);
        if (r.added) { spent = r.newSpent; added = true; }
      } else {
        // Otherwise, add one more of an existing item (the cheapest that fits)
        for (const p of products) {
          const existing = suggestions.find(s => s.productId === p.id);
          if (!existing) continue;
          if (existing.quantity >= p.stock) continue;
          if (p.price > remaining) continue;
          const r = tryAddOne(p, suggestions, spent, groceryBudget);
          if (r.added) { spent = r.newSpent; added = true; break; }
        }
      }

      if (added) madeProgress = true;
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
    const utilization = ((spent / groceryBudget) * 100).toFixed(0);
    message = `Found ${suggestions.length} products for ${input.people} people across ${detected.length} categories. Budget utilization: ${utilization}%`;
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

Write-Host "`n>>> Clearing cache..." -ForegroundColor Cyan
Remove-Item -Recurse -Force .next -ErrorAction SilentlyContinue

Write-Host "`n=========================================" -ForegroundColor Green
Write-Host "  AI BUDGET FIX COMPLETE!" -ForegroundColor Green
Write-Host "=========================================" -ForegroundColor Green
Write-Host "`nRun: npm run dev" -ForegroundColor Yellow
Write-Host "`nThe AI now uses budget in 2 phases:" -ForegroundColor Cyan
Write-Host "  Phase 1: Meet per-person targets for each category" -ForegroundColor White
Write-Host "  Phase 2: Add variety/more quantity until budget used" -ForegroundColor White