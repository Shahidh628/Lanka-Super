import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/services/prisma";

type Params = Promise<{ id: string }>;

export async function PATCH(req: Request, { params }: { params: Params }) {
  const session = await auth();
  if (!session || session.user.role !== "ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { id } = await params;
  const data = await req.json();
  const updated = await prisma.product.update({
    where: { id },
    data: {
      name: data.name,
      description: data.description || null,
      price: data.price,
      unit: data.unit,
      stock: data.stock,
      imageUrl: data.imageUrl || null,
      isAvailable: data.isAvailable,
      categoryId: data.categoryId,
      salePrice: data.salePrice,
      saleEndsAt: data.saleEndsAt ? new Date(data.saleEndsAt) : null,
    },
  });
  return NextResponse.json(updated);
}

export async function DELETE(_req: Request, { params }: { params: Params }) {
  const session = await auth();
  if (!session || session.user.role !== "ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { id } = await params;
  try {
    await prisma.product.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch {
    await prisma.product.update({ where: { id }, data: { isAvailable: false } });
    return NextResponse.json({ success: true, hidden: true });
  }
}