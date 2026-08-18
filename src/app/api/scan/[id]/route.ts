import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/services/prisma";
import { verifyScanToken } from "@/services/scanToken";

type Params = Promise<{ id: string }>;

const STATUS_FLOW = ["PENDING", "CONFIRMED", "PREPARING", "OUT_FOR_DELIVERY", "DELIVERED"];

function generateOTP() {
  return Math.floor(1000 + Math.random() * 9000).toString();
}

// Scanning an order's QR code advances it one step through the fulfillment
// pipeline: PENDING -> CONFIRMED -> PREPARING -> OUT_FOR_DELIVERY.
// The final DELIVERED step still requires the customer's OTP (existing flow) -
// scanning alone never marks an order DELIVERED, so a lost/copied QR code
// can't be used to fake a completed delivery.
export async function POST(req: Request, { params }: { params: Params }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (session.user.role !== "ADMIN" && session.user.role !== "DELIVERY_PARTNER") {
    return NextResponse.json({ error: "Only admin or delivery staff can scan orders" }, { status: 403 });
  }

  const { id } = await params;

  const order = await prisma.order.findUnique({ where: { id } });
  if (!order) return NextResponse.json({ error: "Order not found" }, { status: 404 });

  // Require proof this came from an actual, recent camera scan of this order's QR code —
  // not just from loading or refreshing the /scan/[id] page, which would otherwise let
  // someone advance an order through every remaining status without ever re-scanning it.
  // The token is bound to the order's status at scan time, so it stops working the instant
  // a confirm actually succeeds — a rapid refresh-and-click-again can't reuse it either.
  const body = await req.json().catch(() => ({}));
  const scanToken = typeof body?.scanToken === "string" ? body.scanToken : null;
  if (!verifyScanToken(id, order.status, scanToken)) {
    return NextResponse.json(
      { error: "This confirmation has expired — please scan the QR code again." },
      { status: 400 }
    );
  }

  let justAssigned = false;
  if (session.user.role === "DELIVERY_PARTNER") {
    const partner = await prisma.deliveryPartner.findUnique({ where: { userId: session.user.id } });
    if (!partner) {
      return NextResponse.json({ error: "Delivery partner profile not found" }, { status: 403 });
    }
    if (order.deliveryPartnerId && order.deliveryPartnerId !== partner.id) {
      return NextResponse.json({ error: "This order is already assigned to another delivery partner" }, { status: 403 });
    }
    if (!order.deliveryPartnerId) {
      // Whoever scans the parcel's QR first claims it for delivery — no admin
      // pre-assignment required. Keep the in-memory copy in sync so the rest
      // of this handler (status-flow checks below) sees the new assignment.
      await prisma.order.update({ where: { id }, data: { deliveryPartnerId: partner.id } });
      order.deliveryPartnerId = partner.id;
      justAssigned = true;
    }
  }

  if (order.status === "CANCELLED") {
    return NextResponse.json({ error: "This order was cancelled", status: order.status }, { status: 400 });
  }

  if (order.status === "DELIVERED") {
    return NextResponse.json({ message: "Order already delivered", status: order.status });
  }

  if (order.status === "OUT_FOR_DELIVERY") {
    return NextResponse.json({
      message: "Order is already out for delivery. Ask the customer for their OTP to complete delivery.",
      status: order.status,
      needsOtp: true,
    });
  }

  const currentIndex = STATUS_FLOW.indexOf(order.status);
  const nextStatus = STATUS_FLOW[currentIndex + 1];

  if (nextStatus === "OUT_FOR_DELIVERY" && !order.deliveryPartnerId) {
    return NextResponse.json(
      { error: "Assign a delivery partner to this order before it can go out for delivery" },
      { status: 400 }
    );
  }

  const data: { status: string; otp?: string } = { status: nextStatus };
  if (nextStatus === "OUT_FOR_DELIVERY" && !order.otp) data.otp = generateOTP();

  const updated = await prisma.order.update({ where: { id }, data });

  return NextResponse.json({
    message: justAssigned
      ? `Assigned to you and advanced to ${nextStatus.replace(/_/g, " ")}`
      : `Order advanced to ${nextStatus.replace(/_/g, " ")}`,
    status: updated.status,
    orderNumber: order.orderNumber,
    assigned: justAssigned,
  });
}
