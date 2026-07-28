import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/services/prisma";

type Params = Promise<{ id: string }>;

export async function PATCH(req: Request, { params }: { params: Params }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  const { quantity } = await req.json();
  if (quantity < 1) return NextResponse.json({ error: "Invalid quantity" }, { status: 400 });
  await prisma.cartItem.update({ where: { id }, data: { quantity } });
  return NextResponse.json({ success: true });
}

export async function DELETE(_req: Request, { params }: { params: Params }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  await prisma.cartItem.delete({ where: { id } });
  return NextResponse.json({ success: true });
}