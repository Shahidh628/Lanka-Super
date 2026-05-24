import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const customer = await prisma.customer.findUnique({
    where: { userId: session.user.id },
    include: { carts: { include: { items: { include: { product: true } } } } },
  });

  const cart = customer?.carts[0];
  return NextResponse.json({ items: cart?.items ?? [] });
}