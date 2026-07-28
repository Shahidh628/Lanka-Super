import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { generateRecommendation } from "@/services/ai-recommender";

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