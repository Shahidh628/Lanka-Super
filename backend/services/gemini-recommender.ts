import { GoogleGenerativeAI } from "@google/generative-ai";
import { prisma } from "./prisma";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || "");

export type MealSuggestion = {
  productId: string;
  productName: string;
  imageUrl: string | null;
  unit: string;
  unitPrice: number;
  quantity: number;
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

  const prompt = `You are a Sri Lankan grocery shopping assistant. List the basic ingredients needed to cook "${meal}" for ${people} people.

Return ONLY a JSON array of ingredient names, lowercase, simple words. Example for "biriyani for 4 people":
["rice", "chicken", "onion", "tomato", "yogurt", "garlic", "ginger", "chili", "salt", "oil"]

For meal: ${meal} for ${people} people:`;

  let ingredients: string[] = [];
  let usedFallback = false;
  try {
    const result = await model.generateContent(prompt);
    const text = result.response.text().trim();
    const match = text.match(/\[[\s\S]*\]/);
    if (match) {
      ingredients = JSON.parse(match[0]);
    }
    if (ingredients.length === 0) {
      throw new Error("Gemini returned no parsable ingredient list");
    }
  } catch (err) {
    console.error("Gemini error:", err);
    ingredients = ["rice", "vegetables", "oil", "salt"];
    usedFallback = true;
  }

  const allProducts = await prisma.product.findMany({
    where: { isAvailable: true, stock: { gt: 0 } },
    include: { category: true },
  });

  const now = new Date();
  const suggestions: MealSuggestion[] = [];
  const matched = new Set<string>();
  const notFound: string[] = [];

  for (const ingredient of ingredients) {
    const ing = ingredient.toLowerCase().trim();

    const match = allProducts.find(p => {
      if (matched.has(p.id)) return false;
      const name = p.name.toLowerCase();
      const cat = p.category.name.toLowerCase();
      return name.includes(ing) || ing.includes(name.split(" ")[0]) ||
             cat.includes(ing) || ing.includes(cat);
    });

    if (match) {
      matched.add(match.id);
      const onSale = match.salePrice !== null && (!match.saleEndsAt || match.saleEndsAt > now);
      const price = onSale ? match.salePrice! : match.price;
      const qty = 1;
      suggestions.push({
        productId: match.id,
        productName: match.name,
        imageUrl: match.imageUrl,
        unit: match.unit,
        unitPrice: price,
        quantity: qty,
        lineTotal: price * qty,
        categoryName: match.category.name,
      });
    } else {
      notFound.push(ingredient);
    }
  }

  let groceryTotal = suggestions.reduce((s, x) => s + x.lineTotal, 0);

  while (groceryTotal > groceryBudget && suggestions.length > 0) {
    suggestions.sort((a, b) => b.lineTotal - a.lineTotal);
    const removed = suggestions.shift();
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
      : suggestions.length > 0
        ? `Suggested ingredients for ${meal}`
        : "Could not find matching products for this meal",
    usedFallback,
  };
}
