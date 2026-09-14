import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/services/prisma";
import { calculateDeliveryFee } from "@/services/delivery";
import { lineTotal, formatQuantity } from "@/utils/unit";

export async function POST(req: Request) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const { fullName, phone, addressLine, city, postalCode, paymentMethod, latitude, longitude, cardBrand, cardLast4, paymentStatus } = body;

  // Require a real, filled-in address and a confirmed map location before an order can be
  // created. Without this, orders could be placed with blank fields / no pin, and the delivery
  // fee would silently fall back to the shop's minimum fee instead of being rejected.
  const missingField = [
    ["fullName", fullName],
    ["phone", phone],
    ["addressLine", addressLine],
    ["city", city],
  ].find(([, value]) => typeof value !== "string" || value.trim().length === 0);
  if (missingField) {
    return NextResponse.json({ error: `Please provide your ${missingField[0]}.` }, { status: 400 });
  }

  const hasValidLocation =
    typeof latitude === "number" && typeof longitude === "number" &&
    Number.isFinite(latitude) && Number.isFinite(longitude) &&
    !(latitude === 0 && longitude === 0);
  if (!hasValidLocation) {
    return NextResponse.json(
      { error: "Please pin your delivery location on the map before placing the order." },
      { status: 400 }
    );
  }

  const customer = await prisma.customer.findUnique({
    where: { userId: session.user.id },
    include: { carts: { include: { items: { include: { product: true } } } } },
  });
  if (!customer) return NextResponse.json({ error: "Customer not found" }, { status: 404 });

  const cart = customer.carts;
  if (!cart || cart.items.length === 0) return NextResponse.json({ error: "Cart is empty" }, { status: 400 });

  const cartItems = cart.items;

  // Compute subtotal using sale price if active, and per-gram/ml pricing for weight/volume products
  const now = new Date();
  function lineUnitPrice(product: typeof cartItems[number]["product"]) {
    const onSale = product.salePrice !== null && (!product.saleEndsAt || product.saleEndsAt > now);
    const basePrice = onSale ? product.salePrice! : product.price;
    return lineTotal({ price: basePrice, unit: product.unit, sellByWeight: product.sellByWeight, minQuantity: product.minQuantity }, 1);
  }
  const subtotal = cartItems.reduce((s, i) => s + lineUnitPrice(i.product) * i.quantity, 0);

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
        create: cart.items.map((i) => ({
          productId: i.product.id,
          quantity: i.quantity,
          price: lineUnitPrice(i.product),
          unitLabel: formatQuantity(i.product, i.quantity),
        })),
      },
    },
  });

  // Only clear the cart once payment is actually settled. COD and the (simulated) card-on-file
  // flow are both confirmed the moment the order is placed, so clear immediately. A real PayHere
  // order is created up front as PENDING before the hosted checkout popup even opens - if that
  // popup fails to load/errors out (e.g. a network blip), the customer would otherwise be left
  // with an empty cart and an unpaid order, and no way to just retry the same items. Leaving the
  // cart alone here means a failed PayHere attempt is safely retryable; the cart is instead
  // cleared from the PayHere notify webhook once payment is confirmed (see
  // /api/payments/payhere/notify).
  const isPendingOnlinePayment = paymentMethod === "ONLINE" && (paymentStatus || "PENDING") !== "PAID";
  if (!isPendingOnlinePayment) {
    await prisma.cartItem.deleteMany({ where: { cartId: cart.id } });
  }
  return NextResponse.json({ orderNumber: order.orderNumber, id: order.id });
}