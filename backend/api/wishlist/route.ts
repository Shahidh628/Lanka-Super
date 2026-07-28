import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/services/prisma";

export async function GET() {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const customer = await prisma.customer.findUnique({ where: { userId: session.user.id } });
  if (!customer) return NextResponse.json({ items: [] });
  const items = await prisma.wishlist.findMany({
    where: { customerId: customer.id },
    include: { product: { include: { category: true } } },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json({ items });
}

export async function POST(req: Request) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { productId } = await req.json();
  const customer = await prisma.customer.findUnique({ where: { userId: session.user.id } });
  if (!customer) return NextResponse.json({ error: "No customer" }, { status: 404 });
  try {
    const item = await prisma.wishlist.create({
      data: { customerId: customer.id, productId },
    });
    return NextResponse.json(item);
  } catch {
    // Already in wishlist - remove (toggle)
    await prisma.wishlist.deleteMany({ where: { customerId: customer.id, productId } });
    return NextResponse.json({ removed: true });
  }
}