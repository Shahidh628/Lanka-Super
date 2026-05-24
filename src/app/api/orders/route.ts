import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { calculateDeliveryFee } from "@/lib/delivery";

export async function POST(req: Request) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const { fullName, phone, addressLine, city, postalCode, paymentMethod, latitude, longitude } = body;

  const customer = await prisma.customer.findUnique({
    where: { userId: session.user.id },
    include: { carts: { include: { items: { include: { product: true } } } } },
  });
  if (!customer) return NextResponse.json({ error: "Customer not found" }, { status: 404 });

  const cart = customer.carts[0];
  if (!cart || cart.items.length === 0) return NextResponse.json({ error: "Cart is empty" }, { status: 400 });

  const subtotal = cart.items.reduce((s, i) => s + i.product.price * i.quantity, 0);
  const { fee: deliveryFee } = await calculateDeliveryFee(latitude ?? null, longitude ?? null);
  const total = subtotal + deliveryFee;

  const address = await prisma.address.create({
    data: {
      customerId: customer.id, fullName, phone, addressLine, city,
      postalCode: postalCode || null,
      latitude: latitude || null,
      longitude: longitude || null,
    },
  });

  const orderNumber = "ORD" + Date.now().toString().slice(-8);

  const order = await prisma.order.create({
    data: {
      orderNumber, customerId: customer.id, addressId: address.id,
      subtotal, deliveryFee, total, paymentMethod, status: "PENDING",
      items: {
        create: cart.items.map((i) => ({ productId: i.product.id, quantity: i.quantity, price: i.product.price })),
      },
    },
  });

  await prisma.cartItem.deleteMany({ where: { cartId: cart.id } });
  return NextResponse.json({ orderNumber: order.orderNumber, id: order.id });
}