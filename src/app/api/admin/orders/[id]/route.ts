import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/services/prisma";

type Params = Promise<{ id: string }>;

function generateOTP() {
  return Math.floor(1000 + Math.random() * 9000).toString();
}

export async function PATCH(req: Request, { params }: { params: Params }) {
  const session = await auth();
  if (!session || session.user.role !== "ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { id } = await params;
  const { status, deliveryPartnerId, paymentStatus } = await req.json();

  const data: { status: string; deliveryPartnerId: string | null; paymentStatus: string; otp?: string } = {
    status, deliveryPartnerId, paymentStatus,
  };
  const existing = await prisma.order.findUnique({ where: { id } });
  if (status === "OUT_FOR_DELIVERY" && !existing?.otp) {
    data.otp = generateOTP();
  }

  const updated = await prisma.order.update({ where: { id }, data });
  return NextResponse.json(updated);
}