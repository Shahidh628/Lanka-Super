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