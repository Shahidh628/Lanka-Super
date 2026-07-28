import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/services/prisma";

type Params = Promise<{ id: string }>;

export async function GET(_req: Request, { params }: { params: Params }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  const messages = await prisma.chatMessage.findMany({
    where: { orderId: id },
    orderBy: { createdAt: "asc" },
  });
  return NextResponse.json({ messages });
}

export async function POST(req: Request, { params }: { params: Params }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  const { message, sender } = await req.json();
  if (!message?.trim()) return NextResponse.json({ error: "Empty" }, { status: 400 });

  const data: { orderId: string; sender: string; message: string; customerId?: string; deliveryPartnerId?: string } = {
    orderId: id, sender, message,
  };
  if (sender === "CUSTOMER") {
    const c = await prisma.customer.findUnique({ where: { userId: session.user.id } });
    if (c) data.customerId = c.id;
  } else if (sender === "PARTNER") {
    const p = await prisma.deliveryPartner.findUnique({ where: { userId: session.user.id } });
    if (p) data.deliveryPartnerId = p.id;
  }
  const msg = await prisma.chatMessage.create({ data });
  return NextResponse.json(msg);
}