import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/services/prisma";
import { generatePayhereHash, getPayhereMerchantId, payhereConfigured } from "@/services/payhere";
import { getBaseUrl } from "@/utils/baseUrl";

// Generates the payment fields (including the signed hash) that the client needs to
// launch PayHere's hosted checkout popup. The merchant secret never leaves the server —
// only the resulting hash does.
export async function POST(req: Request) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!payhereConfigured) {
    return NextResponse.json({ error: "Card payment isn't configured yet" }, { status: 503 });
  }

  const { orderId } = await req.json();
  if (!orderId || typeof orderId !== "string") {
    return NextResponse.json({ error: "Missing orderId" }, { status: 400 });
  }

  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { customer: true, address: true },
  });
  if (!order) return NextResponse.json({ error: "Order not found" }, { status: 404 });
  if (order.customer.userId !== session.user.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  if (order.paymentStatus === "PAID") {
    return NextResponse.json({ error: "This order has already been paid" }, { status: 400 });
  }

  const currency = "LKR";
  const amount = order.total.toFixed(2);
  const hash = generatePayhereHash(order.orderNumber, order.total, currency);

  const nameParts = order.address.fullName.trim().split(/\s+/);
  const firstName = nameParts[0] || order.address.fullName;
  const lastName = nameParts.slice(1).join(" ") || ".";

  // NEXTAUTH_URL (if set) is the source of truth for the public base URL — during local dev
  // with ngrok, set it to the ngrok HTTPS URL so PayHere's server-to-server notify_url call
  // can actually reach this app (it will never call localhost). On Vercel this automatically
  // falls back to the deployment's own URL even if NEXTAUTH_URL isn't set there.
  const baseUrl = getBaseUrl();

  return NextResponse.json({
    merchantId: getPayhereMerchantId(),
    orderId: order.orderNumber,
    amount,
    currency,
    hash,
    items: `Lanka Super order ${order.orderNumber}`,
    firstName,
    lastName,
    email: session.user.email || "customer@lankasuper.lk",
    phone: order.address.phone,
    address: order.address.addressLine,
    city: order.address.city,
    country: "Sri Lanka",
    notifyUrl: `${baseUrl}/api/payments/payhere/notify`,
    returnUrl: `${baseUrl}/customer/orders/success?orderNumber=${order.orderNumber}`,
    cancelUrl: `${baseUrl}/customer/checkout`,
  });
}
