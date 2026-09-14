import { NextResponse } from "next/server";
import { prisma } from "@/services/prisma";
import { verifyPayhereNotify } from "@/services/payhere";

// PayHere calls this server-to-server once a payment is processed (it cannot reach
// localhost — needs a public HTTPS URL, e.g. via ngrok while developing). This is the
// authoritative source of truth for marking an order paid; the client-side onCompleted
// callback in the browser is only used to redirect the customer, never to confirm payment.
export async function POST(req: Request) {
  const form = await req.formData();
  const merchantId = String(form.get("merchant_id") ?? "");
  const orderId = String(form.get("order_id") ?? "");
  const payhereAmount = String(form.get("payhere_amount") ?? "");
  const payhereCurrency = String(form.get("payhere_currency") ?? "");
  const statusCode = String(form.get("status_code") ?? "");
  const md5sig = String(form.get("md5sig") ?? "");

  const valid = verifyPayhereNotify({ merchantId, orderId, payhereAmount, payhereCurrency, statusCode, md5sig });
  if (!valid) {
    console.error("PayHere notify: signature mismatch or not configured", { orderId, merchantId });
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  const order = await prisma.order.findUnique({
    where: { orderNumber: orderId },
    include: { items: true },
  });
  if (!order) {
    console.error("PayHere notify: order not found", { orderId });
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }

  // Defense in depth: even though the signature ties payhere_amount to this exact value
  // (a forged/replayed lower amount would fail the signature check above), also confirm it
  // actually matches what the order costs before marking it paid — belt and braces in case
  // anything ever allows an order's total to change after creation.
  const amountMatches = Math.abs(parseFloat(payhereAmount) - order.total) < 0.01;

  // status_code: 2 = success, 0 = pending, -1 = canceled, -2 = failed, -3 = chargedback
  if (statusCode === "2" && amountMatches && order.paymentStatus !== "PAID") {
    await prisma.order.update({
      where: { id: order.id },
      data: { paymentStatus: "PAID", cardBrand: "PayHere" },
    });

    // The cart was deliberately left untouched when this order was created (see /api/orders) so
    // a failed PayHere attempt could be retried with the same items still in the cart. Now that
    // payment is actually confirmed, remove just the items that made it into this order - not the
    // whole cart - in case the customer added something else to it in the meantime.
    const orderedProductIds = order.items.map((i) => i.productId);
    if (orderedProductIds.length > 0) {
      await prisma.cartItem.deleteMany({
        where: { cart: { customerId: order.customerId }, productId: { in: orderedProductIds } },
      });
    }
  } else if (statusCode === "2" && !amountMatches) {
    console.error("PayHere notify: amount mismatch, not marking paid", { orderId, payhereAmount, orderTotal: order.total });
  }
  // Failed/cancelled/chargedback payments deliberately leave the order as-is (PENDING) rather
  // than auto-cancelling it — same as an unpaid COD order, it's left for the customer to retry
  // or for an admin to follow up on, never silently marked paid.

  return NextResponse.json({ received: true });
}
