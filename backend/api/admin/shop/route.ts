import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/services/prisma";

export async function PATCH(req: Request) {
  const session = await auth();
  if (!session || session.user.role !== "ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const data = await req.json();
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