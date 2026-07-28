import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/services/prisma";

export async function POST(req: Request) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { orderId, issueType, message } = await req.json();
  const customer = await prisma.customer.findUnique({ where: { userId: session.user.id } });
  if (!customer) return NextResponse.json({ error: "No customer" }, { status: 404 });

  const c = await prisma.complaint.create({
    data: { orderId: orderId || null, customerId: customer.id, issueType, message },
  });
  return NextResponse.json(c);
}