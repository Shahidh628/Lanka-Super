import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/services/prisma";

export async function POST(req: Request) {
  const session = await auth();
  if (!session || session.user.role !== "ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { name, slug, imageUrl } = await req.json();
  if (!name?.trim() || !slug?.trim()) return NextResponse.json({ error: "Name and slug required" }, { status: 400 });

  const existing = await prisma.category.findFirst({ where: { OR: [{ name }, { slug }] } });
  if (existing) return NextResponse.json({ error: "Name or slug already exists" }, { status: 400 });

  const cat = await prisma.category.create({
    data: { name, slug, imageUrl: imageUrl || null },
  });
  return NextResponse.json(cat);
}