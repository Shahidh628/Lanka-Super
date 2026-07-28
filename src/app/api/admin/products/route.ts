import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/services/prisma";

export async function POST(req: Request) {
  const session = await auth();
  if (!session || session.user.role !== "ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const data = await req.json();

  const price = Number(data.price);
  const stock = Number(data.stock);
  const salePrice = data.salePrice === null || data.salePrice === undefined || data.salePrice === "" ? null : Number(data.salePrice);
  const sellByWeight = Boolean(data.sellByWeight);
  // Minimum order amount is optional — blank/undefined means any amount is orderable.
  const minQuantityRaw = data.minQuantity === null || data.minQuantity === undefined || data.minQuantity === "" ? null : Number(data.minQuantity);
  const minQuantity = sellByWeight ? minQuantityRaw : null;

  if (!Number.isFinite(price) || price < 0) return NextResponse.json({ error: "Price cannot be negative" }, { status: 400 });
  if (!Number.isFinite(stock) || stock < 0) return NextResponse.json({ error: "Stock cannot be negative" }, { status: 400 });
  if (salePrice !== null && (!Number.isFinite(salePrice) || salePrice < 0)) return NextResponse.json({ error: "Sale price cannot be negative" }, { status: 400 });
  if (salePrice !== null && salePrice >= price) return NextResponse.json({ error: "Sale price must be less than regular price" }, { status: 400 });
  if (sellByWeight && minQuantity !== null && (!Number.isFinite(minQuantity) || minQuantity < 1)) return NextResponse.json({ error: "Minimum order amount must be at least 1, or left blank for any amount" }, { status: 400 });

  const product = await prisma.product.create({
    data: {
      name: data.name,
      description: data.description || null,
      price,
      unit: data.unit,
      stock,
      sellByWeight,
      minQuantity,
      imageUrl: data.imageUrl || null,
      isAvailable: data.isAvailable,
      categoryId: data.categoryId,
      salePrice,
      saleEndsAt: data.saleEndsAt ? new Date(data.saleEndsAt) : null,
    },
  });
  return NextResponse.json(product);
}