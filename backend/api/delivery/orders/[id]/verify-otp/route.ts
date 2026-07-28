import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/services/prisma";

type Params = Promise<{ id: string }>;

export async function POST(req: Request, { params }: { params: Params }) {
  const session = await auth();
  if (!session || session.user.role !== "DELIVERY_PARTNER") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { id } = await params;
  const { otp } = await req.json();

  const partner = await prisma.deliveryPartner.findUnique({ where: { userId: session.user.id } });
  if (!partner) return NextResponse.json({ error: "Not a partner" }, { status: 403 });

  const order = await prisma.order.findUnique({ where: { id } });
  if (!order || order.deliveryPartnerId !== partner.id) return NextResponse.json({ error: "Not your order" }, { status: 403 });

  if (order.otp !== otp) return NextResponse.json({ error: "Incorrect OTP" }, { status: 400 });

  await prisma.order.update({
    where: { id },
    data: { status: "DELIVERED", paymentStatus: order.paymentMethod === "COD" ? "PAID" : order.paymentStatus },
  });
  return NextResponse.json({ success: true });
}