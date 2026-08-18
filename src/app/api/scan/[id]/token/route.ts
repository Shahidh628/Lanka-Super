import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/services/prisma";
import { generateScanToken } from "@/services/scanToken";

type Params = Promise<{ id: string }>;

// Mints a short-lived proof-of-scan token, called by QrScannerClient right after it
// actually decodes a QR code (not on page load/refresh). /api/scan/[id] then requires
// this token before it will advance the order's status. The order's current status is
// baked into the token so it becomes invalid the instant that status actually changes.
export async function POST(_req: Request, { params }: { params: Params }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (session.user.role !== "ADMIN" && session.user.role !== "DELIVERY_PARTNER") {
    return NextResponse.json({ error: "Only admin or delivery staff can scan orders" }, { status: 403 });
  }

  const { id } = await params;
  const order = await prisma.order.findUnique({ where: { id }, select: { status: true } });
  if (!order) return NextResponse.json({ error: "Order not found" }, { status: 404 });

  return NextResponse.json({ token: generateScanToken(id, order.status) });
}
