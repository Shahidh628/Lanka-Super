import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/services/prisma";

type Params = Promise<{ id: string }>;

export async function GET(_req: Request, { params }: { params: Params }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  const order = await prisma.order.findUnique({
    where: { id },
    include: { deliveryPartner: true },
  });
  if (!order || !order.deliveryPartner) return NextResponse.json({ lat: null, lng: null });
  return NextResponse.json({ lat: order.deliveryPartner.currentLat, lng: order.deliveryPartner.currentLng });
}