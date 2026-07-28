import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/services/prisma";

type Params = Promise<{ id: string }>;

function generateOTP() {
  return Math.floor(1000 + Math.random() * 9000).toString();
}

export async function PATCH(req: Request, { params }: { params: Params }) {
  const session = await auth();
  if (!session || session.user.role !== "DELIVERY_PARTNER") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { id } = await params;
  const { status, rejectionReason } = await req.json();

  const partner = await prisma.deliveryPartner.findUnique({ where: { userId: session.user.id } });
  if (!partner) return NextResponse.json({ error: "Not a partner" }, { status: 403 });

  const order = await prisma.order.findUnique({ where: { id } });
  if (!order || order.deliveryPartnerId !== partner.id) return NextResponse.json({ error: "Not your order" }, { status: 403 });

  const data: { status: string; otp?: string; rejectionReason?: string } = { status };
  if (status === "OUT_FOR_DELIVERY" && !order.otp) data.otp = generateOTP();
  if (rejectionReason) data.rejectionReason = rejectionReason;

  await prisma.order.update({ where: { id }, data });
  return NextResponse.json({ success: true });
}