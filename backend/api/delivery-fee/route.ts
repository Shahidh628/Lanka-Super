import { NextResponse } from "next/server";
import { calculateDeliveryFee } from "@/services/delivery";

export async function POST(req: Request) {
  const { lat, lng, subtotal } = await req.json();
  const result = await calculateDeliveryFee(lat ?? null, lng ?? null, subtotal ?? 0);
  return NextResponse.json({
    fee: result.fee,
    distance: result.distance,
    shopName: result.config.shopName,
    isFree: result.isFree,
    freeDeliveryAbove: result.config.freeDeliveryAbove,
  });
}

export async function GET() {
  const result = await calculateDeliveryFee(null, null, 0);
  return NextResponse.json({
    minFee: result.config.minFee,
    baseFee: result.config.baseFee,
    perKmRate: result.config.perKmRate,
    freeDeliveryAbove: result.config.freeDeliveryAbove,
  });
}