import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/services/prisma";

export async function POST(req: Request) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { productId, quantity } = await req.json();

  const customer = await prisma.customer.findUnique({ where: { userId: session.user.id } });
  if (!customer) return NextResponse.json({ error: "Customer not found" }, { status: 404 });

  // Get or create cart
  let cart = await prisma.cart.findUnique({ where: { customerId: customer.id } });
  if (!cart) {
    cart = await prisma.cart.create({ data: { customerId: customer.id } });
  }

  // Upsert item
  const existing = await prisma.cartItem.findUnique({
    where: { cartId_productId: { cartId: cart.id, productId } },
  });
  if (existing) {
    await prisma.cartItem.update({
      where: { id: existing.id },
      data: { quantity: existing.quantity + (quantity ?? 1) },
    });
  } else {
    await prisma.cartItem.create({
      data: { cartId: cart.id, productId, quantity: quantity ?? 1 },
    });
  }

  return NextResponse.json({ success: true });
}