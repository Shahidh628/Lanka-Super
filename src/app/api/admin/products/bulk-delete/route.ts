import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/services/prisma";

// Deletes multiple products at once. Each product is attempted individually rather than in a
// single prisma.deleteMany, because a product referenced by existing OrderItems can't actually
// be deleted (OrderItem -> Product has no onDelete: Cascade, to preserve order history) - for
// those we fall back to hiding the product instead, matching the single-product delete route's
// behavior, and report back which products were removed vs merely hidden.
export async function POST(req: Request) {
  const session = await auth();
  if (!session || session.user.role !== "ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await req.json().catch(() => ({}));
  const ids = Array.isArray(body?.ids) ? body.ids.filter((id: unknown) => typeof id === "string") : [];

  if (ids.length === 0) {
    return NextResponse.json({ error: "No product ids provided" }, { status: 400 });
  }

  let deleted = 0;
  let hidden = 0;

  for (const id of ids) {
    try {
      await prisma.product.delete({ where: { id } });
      deleted++;
    } catch {
      try {
        await prisma.product.update({ where: { id }, data: { isAvailable: false } });
        hidden++;
      } catch {
        // Product may have already been removed by a concurrent request - skip it.
      }
    }
  }

  return NextResponse.json({ success: true, deleted, hidden, total: ids.length });
}
