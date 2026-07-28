import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/services/prisma";

export async function PATCH(req: Request) {
  const session = await auth();
  if (!session || session.user.role !== "ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const data = await req.json();

  const numericFields = ["shopLat", "shopLng", "baseFee", "perKmRate", "minFee", "freeDeliveryAbove"] as const;
  for (const field of numericFields) {
    const val = Number(data[field]);
    if (!Number.isFinite(val)) return NextResponse.json({ error: `${field} must be a number` }, { status: 400 });
    if (field !== "shopLat" && field !== "shopLng" && val < 0) {
      return NextResponse.json({ error: `${field} cannot be negative` }, { status: 400 });
    }
  }

  const updated = await prisma.shopConfig.upsert({
    where: { id: "default" },
    update: {
      shopName: data.shopName,
      shopAddress: data.shopAddress,
      shopLat: data.shopLat,
      shopLng: data.shopLng,
      baseFee: data.baseFee,
      perKmRate: data.perKmRate,
      minFee: data.minFee,
      freeDeliveryAbove: data.freeDeliveryAbove,
    },
    create: {
      id: "default",
      shopName: data.shopName,
      shopAddress: data.shopAddress,
      shopLat: data.shopLat,
      shopLng: data.shopLng,
      baseFee: data.baseFee,
      perKmRate: data.perKmRate,
      minFee: data.minFee,
      freeDeliveryAbove: data.freeDeliveryAbove,
    },
  });
  return NextResponse.json(updated);
}