import { GoogleGenerativeAI } from "@google/generative-ai";
import { prisma } from "./prisma";
import { lineTotal, formatQuantity } from "@/utils/unit";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || "");

// Categories that make sense as cooking ingredients. Meal suggestions should never pull from
// non-food departments (cleaning supplies, personal care, baby care, etc.) even if a product
// name happens to share a substring with an ingredient (e.g. "ginger" ~ "Ginger Beer").
const INGREDIENT_CATEGORIES = new Set([
  "vegetables", "fruits", "dairy & eggs", "grains & rice", "spices & condiments",
  "meat, fish & seafood", "bakery", "frozen foods", "noodles, pasta & canned food",
]);

// The "core" of most dishes — its protein and its starch/grain base — e.g. the chicken and the
// rice in "chicken biriyani". These are protected from budget-trimming until everything else
// (spices, vegetables, dairy, condiments) has already been cut. See the trimming loop below.
const CORE_CATEGORIES = new Set(["meat, fish & seafood", "grains & rice"]);

function wordBoundaryIncludes(haystack: string, needle: string): boolean {
  if (!needle) return false;
  const escaped = needle.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`\\b${escaped}\\b`, "i").test(haystack);
}

// Tolerates simple English plurals without a full stemming library — e.g. Gemini asks for
// "clove" but the product is named exactly "Cloves". wordBoundaryIncludes alone rejects this
// because "clove" isn't followed by a word boundary inside "cloves" (the "s" is a word char), so
// a product whose entire name is just the plain plural of the ingredient never matches.
function singularize(word: string): string {
  const w = word.toLowerCase();
  if (w.endsWith("ies") && w.length > 4) return w.slice(0, -3) + "y";
  if (/(?:s|x|z|ch|sh)es$/.test(w) && w.length > 3) return w.slice(0, -2);
  if (w.endsWith("s") && !w.endsWith("ss") && w.length > 3) return w.slice(0, -1);
  return w;
}

// A handful of fresh herbs/produce may be filed under a non-food category in the catalog (e.g.
// "Mint leaf" under "Beverages", presumably for iced-tea/mojito use) rather than "Vegetables" or
// "Spices & Condiments". Opening an entire non-food category to ingredient matching would risk
// real drinks (a soda, a ginger beer) getting suggested just because their name contains an
// ingredient word — so instead we allow individual products whose name marks them as a raw
// leaf/herb through, regardless of category.
const RAW_HERB_NAME_HINTS = ["leaf", "leaves"];

// The catalog's "Beverages" category has turned out to also contain several miscategorized dry
// spices (e.g. "cumin powder", "Whole black peppercorns" alongside "mint leaf" above) — these
// keep getting missed or wrongly substituted with a pricier look-alike (e.g. "cumin powder"
// getting skipped in favor of the unrelated "Cumin Seeds" product) simply because they're filed
// under the wrong category. Rather than opening every non-food category (which would let real
// drinks through), only Beverages products whose name marks them as a spice get let in this way.
const MISCATEGORIZED_SPICE_HINTS = ["leaf", "leaves", "powder", "peppercorn", "peppercorns", "seed", "seeds"];

// Common alternate English spellings for the same dish/ingredient that Gemini and our catalog
// don't always agree on (e.g. Gemini says "biriyani masala", the catalog has "Biryani masala") —
// normalized before matching so a spelling difference alone doesn't cause a false "not found".
const SPELLING_VARIANTS: Record<string, string> = {
  biriyani: "biryani",
};

function normalizeSpelling(text: string): string {
  let out = text;
  for (const [from, to] of Object.entries(SPELLING_VARIANTS)) {
    out = out.replace(new RegExp(from, "gi"), to);
  }
  return out;
}

// Which measurement family a product's base unit belongs to — used to tell whether an AI-given
// gram/ml amount actually applies to a given product (a "kg" product wants grams, an "L" product
// wants ml; mismatches fall back to a sane default rather than misapplying the number).
function unitFamily(unit: string): "weight" | "volume" | null {
  const u = unit.trim().toLowerCase();
  if (u === "kg" || u === "g") return "weight";
  if (u === "l" || u === "ml") return "volume";
  return null;
}

type RawIngredient = { name: string; amount: number; unit: "g" | "ml" | "pcs" };

const FALLBACK_INGREDIENTS: RawIngredient[] = [
  { name: "rice", amount: 500, unit: "g" },
  { name: "vegetables", amount: 300, unit: "g" },
  { name: "oil", amount: 30, unit: "ml" },
  { name: "salt", amount: 10, unit: "g" },
];

export type MealSuggestion = {
  productId: string;
  productName: string;
  imageUrl: string | null;
  unit: string;
  unitPrice: number;
  quantity: number;
  quantityLabel: string;
  lineTotal: number;
  categoryName: string;
};

export type MealResult = {
  meal: string;
  ingredients: string[];
  suggestions: MealSuggestion[];
  groceryTotal: number;
  deliveryFee: number;
  grandTotal: number;
  remainingBudget: number;
  budget: number;
  notFound: string[];
  message: string;
  usedFallback: boolean;
};

export async function getMealRecommendations(
  meal: string,
  people: number,
  budget: number,
  deliveryFee: number
): Promise<MealResult> {
  const groceryBudget = budget - deliveryFee;

  const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

  const prompt = `You are a Sri Lankan grocery shopping assistant helping a customer cook a specific dish at home.

List ONLY the real, edible cooking ingredients needed to make "${meal}" for ${people} people — the actual items that go into the recipe (proteins, vegetables, spices, grains, dairy, etc.) — each with a realistic amount for that many people.

Rules:
- Always include the main starch/grain base if the dish needs one (e.g. rice for biriyani, flour for roti).
- Include the whole and ground spices actually used in an authentic version of this dish, in realistic small amounts — spices are measured in grams, not kilograms (e.g. ginger for 4 people is around 20-40g, not 1kg).
- Do NOT include beverages, snacks, desserts, side dishes, or anything not directly cooked into this recipe.
- Do NOT include any non-food items (no tissues, cleaning products, packaging, utensils, etc.).
- Use simple, lowercase, singular ingredient names (e.g. "onion" not "onions", "chicken" not "chicken pieces").
- For each ingredient give "amount" (a number) and "unit": use "g" for anything measured by weight (spices, vegetables, meat, rice, flour, etc.), "ml" for liquids (oil, milk, water), or "pcs" for items counted individually (eggs, whole limes).

Return ONLY a JSON array of objects, nothing else, in this exact shape. Example for "chicken biriyani for 4 people":
[{"name":"basmati rice","amount":600,"unit":"g"},{"name":"chicken","amount":800,"unit":"g"},{"name":"onion","amount":300,"unit":"g"},{"name":"tomato","amount":200,"unit":"g"},{"name":"yogurt","amount":150,"unit":"g"},{"name":"garlic","amount":20,"unit":"g"},{"name":"ginger","amount":20,"unit":"g"},{"name":"chili powder","amount":15,"unit":"g"},{"name":"turmeric","amount":5,"unit":"g"},{"name":"cinnamon","amount":5,"unit":"g"},{"name":"cardamom","amount":5,"unit":"g"},{"name":"salt","amount":15,"unit":"g"},{"name":"oil","amount":60,"unit":"ml"}]`;

  async function tryGenerate(): Promise<RawIngredient[]> {
    const result = await model.generateContent(prompt);
    const text = result.response.text().trim();
    const match = text.match(/\[[\s\S]*\]/);
    if (!match) throw new Error("Gemini returned no parsable ingredient list");
    const parsed = JSON.parse(match[0]);
    if (!Array.isArray(parsed)) throw new Error("Gemini response was not a JSON array");
    const list = parsed
      .filter((x): x is { name: unknown; amount: unknown; unit: unknown } => !!x && typeof x.name === "string")
      .map((x) => ({
        name: x.name as string,
        amount: Number(x.amount) > 0 ? Number(x.amount) : 100,
        unit: x.unit === "ml" || x.unit === "pcs" ? x.unit : "g",
      }));
    if (list.length === 0) throw new Error("Gemini returned an empty ingredient list");
    return list;
  }

  let rawIngredients: RawIngredient[] = [];
  let usedFallback = false;
  // Gemini occasionally errors on a transient blip rather than a real failure (a 503 was observed
  // during testing) - retrying once before giving up avoids falling back to generic staples for
  // what's often just a one-off hiccup, on both Vercel and localhost.
  try {
    rawIngredients = await tryGenerate();
  } catch (err) {
    console.error("Gemini error (attempt 1 of 2):", err);
    try {
      await new Promise((resolve) => setTimeout(resolve, 1000));
      rawIngredients = await tryGenerate();
    } catch (err2) {
      console.error("Gemini error (attempt 2 of 2):", err2);
      rawIngredients = FALLBACK_INGREDIENTS;
      usedFallback = true;
    }
  }
  const ingredients = rawIngredients.map((i) => i.name);

  const allProducts = await prisma.product.findMany({
    where: { isAvailable: true, stock: { gt: 0 } },
    include: { category: true },
  });

  // Only match against genuine cooking-ingredient categories — this is what keeps things like
  // "Ginger Beer" or household/personal-care items from being suggested for a recipe. Raw
  // herbs/leaves are let through regardless of category (see RAW_HERB_NAME_HINTS above).
  const cookingProducts = allProducts.filter(p => {
    const name = p.name.toLowerCase();
    const category = p.category.name.toLowerCase();
    if (INGREDIENT_CATEGORIES.has(category)) return true;
    if (RAW_HERB_NAME_HINTS.some(hint => name.includes(hint))) return true;
    if (category === "beverages" && MISCATEGORIZED_SPICE_HINTS.some(hint => name.includes(hint))) return true;
    return false;
  });

  const now = new Date();
  const suggestions: MealSuggestion[] = [];
  const matched = new Set<string>();
  const notFound: string[] = [];

  for (const raw of rawIngredients) {
    const ing = normalizeSpelling(raw.name.toLowerCase().trim());

    // Two passes: first look for a product whose full name actually contains the ingredient
    // phrase (the strongest, most specific signal) before falling back to the looser
    // first-word/plural match. Without this split, a precise match like "cumin powder" could
    // lose out to an unrelated product like "Cumin Seeds" just because both start with "cumin"
    // and the fallback rule doesn't distinguish "found the real thing" from "found something
    // that merely shares a first word".
    const exactMatch = cookingProducts.find(p => {
      if (matched.has(p.id)) return false;
      return wordBoundaryIncludes(normalizeSpelling(p.name.toLowerCase()), ing);
    });

    const match = exactMatch ?? cookingProducts.find(p => {
      if (matched.has(p.id)) return false;
      const name = normalizeSpelling(p.name.toLowerCase());
      const words = name.split(" ").filter(Boolean);
      const firstWord = words[0];
      // For multi-word product names, require EVERY word (not just the first) to show up
      // somewhere in the ingredient phrase before treating a shared first word as a match.
      // Matching on the first word alone let generic descriptors wrongly stand in for each
      // other — ingredient "red lentil" was matching product "Red Rice" purely because both
      // start with "red", even though they're completely different foods.
      if (words.length > 1) {
        const allWordsPresent = words.every(w => wordBoundaryIncludes(ing, w) || wordBoundaryIncludes(ing, singularize(w)));
        if (allWordsPresent) return true;
      }
      // Fallback for products whose whole name is just the plain plural of the ingredient
      // (e.g. "Cloves" for "clove") — word-boundary matching alone rejects those.
      return singularize(firstWord) === singularize(ing);
    });

    if (match) {
      matched.add(match.id);
      const onSale = match.salePrice !== null && (!match.saleEndsAt || match.saleEndsAt > now);
      const price = onSale ? match.salePrice! : match.price;
      const priced = { price, unit: match.unit, sellByWeight: match.sellByWeight, minQuantity: match.minQuantity };

      // Sold loose (kg/g/L/ml): use the AI's gram/ml estimate directly, as long as it's in the
      // right measurement family for this product. A mismatch (e.g. AI said "pcs") or a missing
      // amount falls back to a sensible 100g/100ml default rather than buying a whole kilo.
      // Sold as a whole unit (each/pack/bottle): one of that unit covers a single recipe.
      const qty = match.sellByWeight
        ? Math.max(
            Math.round((unitFamily(match.unit) === (raw.unit === "ml" ? "volume" : raw.unit === "g" ? "weight" : null) ? raw.amount : 100) / 5) * 5,
            match.minQuantity ?? 1
          )
        : raw.unit === "pcs"
          ? Math.max(1, Math.round(raw.amount))
          : 1;

      suggestions.push({
        productId: match.id,
        productName: match.name,
        imageUrl: match.imageUrl,
        unit: match.unit,
        unitPrice: price,
        quantity: qty,
        quantityLabel: formatQuantity(priced, qty),
        lineTotal: lineTotal(priced, qty),
        categoryName: match.category.name,
      });
    } else {
      notFound.push(raw.name);
    }
  }

  let groceryTotal = suggestions.reduce((s, x) => s + x.lineTotal, 0);
  let coreIngredientsCut = false;

  // When the recipe doesn't fit the budget, trim the priciest item — but protect the dish's
  // "core" (its protein and its starch/grain base) until every other ingredient (spices,
  // condiments, vegetables, dairy, etc.) has already been cut. Without this, "chicken biriyani"
  // would lose its chicken and rice first, simply because they're the most expensive line items,
  // while cheap garnish spices survive — leaving something that isn't the requested dish at all.
  while (groceryTotal > groceryBudget && suggestions.length > 0) {
    const trimmable = suggestions.filter(s => !CORE_CATEGORIES.has(s.categoryName.toLowerCase()));
    const pool = trimmable.length > 0 ? trimmable : suggestions;
    if (trimmable.length === 0) coreIngredientsCut = true;

    let priciest = pool[0];
    for (const s of pool) if (s.lineTotal > priciest.lineTotal) priciest = s;

    const idx = suggestions.findIndex(s => s.productId === priciest.productId);
    const [removed] = suggestions.splice(idx, 1);
    if (removed) notFound.push(`${removed.productName} (over budget)`);
    groceryTotal = suggestions.reduce((s, x) => s + x.lineTotal, 0);
  }

  return {
    meal,
    ingredients,
    suggestions,
    groceryTotal,
    deliveryFee,
    grandTotal: groceryTotal + deliveryFee,
    remainingBudget: budget - (groceryTotal + deliveryFee),
    budget,
    notFound,
    message: usedFallback
      ? "AI service is temporarily unavailable - showing basic staple ingredients instead"
      : coreIngredientsCut
        ? `This budget isn't enough to fit even the core ingredients (protein/grain) for ${meal} — try increasing the budget or cooking for fewer people`
        : suggestions.length > 0
          ? `Suggested ingredients for ${meal}`
          : "Could not find matching products for this meal",
    usedFallback,
  };
}
