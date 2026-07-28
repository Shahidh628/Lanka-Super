import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/services/prisma";

export async function POST(req: Request) {
  const session = await auth();
  if (!session || session.user.role !== "ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const data = await req.json();
  const product = await prisma.product.create({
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
  return NextResponse.json(product);
}