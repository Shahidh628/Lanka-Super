import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { getMealRecommendations } from "@/services/gemini-recommender";
import { calculateDeliveryFee } from "@/services/delivery";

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