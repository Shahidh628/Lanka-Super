import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { getMealRecommendations } from "@/services/gemini-recommender";
import { calculateDeliveryFee } from "@/services/delivery";

// Gemini's response for this prompt has been observed taking 20-35+ seconds. Vercel's default
// serverless function limit (10s on Hobby, and well under a minute elsewhere unless raised) is
// shorter than that, so without this the function gets killed mid-request before Gemini responds
// - which looks identical to a real Gemini failure and silently falls back to generic staples.
// This raises the ceiling to what Vercel allows for the project's plan (capped server-side either
// way, so it's safe to ask for more than a given plan actually grants).
export const maxDuration = 60;

export async function POST(req: Request) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { meal, people, budget, latitude, longitude } = await req.json();

  if (!meal || !budget || latitude == null || longitude == null) {
    return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
  }

  const { fee: deliveryFee, distance, isFree } = await calculateDeliveryFee(
    latitude, longitude, 0
  );

  const result = await getMealRecommendations(
    meal,
    Number(people) || 4,
    Number(budget),
    isFree ? 0 : deliveryFee
  );

  return NextResponse.json({ ...result, distance });
}