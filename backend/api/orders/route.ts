import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/services/prisma";
import { calculateDeliveryFee } from "@/services/delivery";

export async function POST(req: Request) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const { fullName, phone, addressLine, city, postalCode, paymentMethod, latitude, longitude, cardBrand, cardLast4, paymentStatus } = body;

  const customer = await prisma.customer.findUnique({
    where: { userId: session.user.id },
    include: { carts: { include: { items: { include: { product: true } } } } },
  });
  if (!customer) return NextResponse.json({ error: "Customer not found" }, { status: 404 });

  const cart = customer.carts;
  if (!cart || cart.items.length === 0) return NextResponse.json({ error: "Cart is empty" }, { status: 400 });

  // Compute subtotal using sale price if active
  const now = new Date();
  const subtotal = cart.items.reduce((s, i) => {
    const onSale = i.product.salePrice !== null && (!i.product.saleEndsAt || i.product.saleEndsAt > now);
    const price = onSale ? i.product.salePrice! : i.product.price;
    return s + price * i.quantity;
  }, 0);

  const { fee: deliveryFee } = await calculateDeliveryFee(latitude ?? null, longitude ?? null, subtotal);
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
      subtotal, deliveryFee, total, paymentMethod,
      paymentStatus: paymentStatus || "PENDING",
      cardBrand: cardBrand || null,
      cardLast4: cardLast4 || null,
      status: "PENDING",
      items: {
        create: cart.items.map((i) => {
          const onSale = i.product.salePrice !== null && (!i.product.saleEndsAt || i.product.saleEndsAt > now);
          const price = onSale ? i.product.salePrice! : i.product.price;
          return { productId: i.product.id, quantity: i.quantity, price };
        }),
      },
    },
  });

  await prisma.cartItem.deleteMany({ where: { cartId: cart.id } });
  return NextResponse.json({ orderNumber: order.orderNumber, id: order.id });
}