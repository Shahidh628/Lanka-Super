import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/services/prisma";

type Params = Promise<{ id: string }>;

export async function PATCH(req: Request, { params }: { params: Params }) {
  const session = await auth();
  if (!session || session.user.role !== "ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { id } = await params;
  const { name, slug, imageUrl } = await req.json();
  if (!name?.trim() || !slug?.trim()) return NextResponse.json({ error: "Name and slug required" }, { status: 400 });

  const existing = await prisma.category.findFirst({
    where: { OR: [{ name }, { slug }], NOT: { id } },
  });
  if (existing) return NextResponse.json({ error: "Name or slug already exists" }, { status: 400 });

  const cat = await prisma.category.update({
    where: { id },
    data: { name, slug, imageUrl: imageUrl || null },
  });
  return NextResponse.json(cat);
}

export async function DELETE(_req: Request, { params }: { params: Params }) {
  const session = await auth();
  if (!session || session.user.role !== "ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { id } = await params;
  const count = await prisma.product.count({ where: { categoryId: id } });
  if (count > 0) return NextResponse.json({ error: "Has products" }, { status: 400 });
  await prisma.category.delete({ where: { id } });
  return NextResponse.json({ success: true });
}