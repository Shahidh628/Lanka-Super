import { NextResponse } from "next/server";
import * as XLSX from "xlsx";
import { auth } from "@/auth";
import { prisma } from "@/services/prisma";
import { isWeightVolumeUnit } from "@/utils/unit";

type RowResult = { row: number; name: string; status: "created" | "updated" | "error"; errors?: string[] };

function slugify(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "category";
}

async function uniqueSlug(base: string): Promise<string> {
  let slug = slugify(base);
  let n = 2;
  // Keep trying until we find a slug that isn't already taken.
  while (await prisma.category.findUnique({ where: { slug } })) {
    slug = `${slugify(base)}-${n}`;
    n++;
  }
  return slug;
}

function str(v: unknown): string {
  if (v === null || v === undefined) return "";
  return String(v).trim();
}

function num(v: unknown): number {
  if (v === null || v === undefined || v === "") return NaN;
  return Number(v);
}

// Pulls the leading number out of values like "100g", "250 ml", "1.5kg" — used for
// the minimum-order-amount column, which some spreadsheets write with units attached.
function leadingNum(v: unknown): number {
  const s = str(v);
  const match = s.match(/-?\d+(\.\d+)?/);
  return match ? Number(match[0]) : NaN;
}

function toYesNo(v: unknown, defaultValue: boolean): boolean {
  const s = str(v).toLowerCase();
  if (!s) return defaultValue;
  return s === "yes" || s === "true" || s === "1";
}

// Column headers people actually use vary a lot ("Product Name" vs "Name", "Price (Rs.)" vs
// "Price", etc.) — accept common variants instead of forcing an exact match to the template.
const COLUMN_ALIASES: Record<string, string[]> = {
  name: ["name", "product name"],
  category: ["category"],
  description: ["description"],
  price: ["price", "price (rs.)", "price(rs.)", "price rs", "price rs."],
  unit: ["unit"],
  stock: ["stock"],
  sellByWeight: ["sell by weight", "allow partial/gram purchase", "allow partial gram purchase", "allow partial purchase", "sold by weight"],
  minQuantity: ["min quantity", "minimum order amount", "minimum quantity", "min order amount"],
  imageUrl: ["image url", "imageurl", "image"],
  salePrice: ["sale price"],
  saleEndsAt: ["sale ends at", "sale end date", "sale ends"],
  available: ["available"],
};

function normalizeRow(row: Record<string, unknown>): Record<string, unknown> {
  const lower: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(row)) lower[k.trim().toLowerCase()] = v;
  return lower;
}

function field(lowerRow: Record<string, unknown>, key: keyof typeof COLUMN_ALIASES): unknown {
  for (const alias of COLUMN_ALIASES[key]) {
    if (alias in lowerRow && lowerRow[alias] !== "") return lowerRow[alias];
  }
  return "";
}

export async function POST(req: Request) {
  const session = await auth();
  if (!session || session.user.role !== "ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const formData = await req.formData();
  const file = formData.get("file");
  if (!file || typeof file === "string") return NextResponse.json({ error: "No file uploaded" }, { status: 400 });

  let rows: Record<string, unknown>[];
  try {
    const buffer = Buffer.from(await file.arrayBuffer());
    const workbook = XLSX.read(buffer, { type: "buffer", cellDates: true });
    const sheetName = workbook.SheetNames.includes("Products") ? "Products" : workbook.SheetNames[0];
    const sheet = workbook.Sheets[sheetName];
    rows = XLSX.utils.sheet_to_json(sheet, { defval: "" });
  } catch {
    return NextResponse.json({ error: "Could not read that file. Make sure it's a valid .xlsx file." }, { status: 400 });
  }

  const results: RowResult[] = [];
  const categoryCache = new Map<string, string>(); // lowercased category name -> categoryId

  for (let i = 0; i < rows.length; i++) {
    const row = normalizeRow(rows[i]);
    const excelRow = i + 2; // account for header row
    const name = str(field(row, "name"));
    if (!name) continue; // blank row, skip silently

    const errors: string[] = [];
    const categoryName = str(field(row, "category"));
    const description = str(field(row, "description")) || null;
    const price = num(field(row, "price"));
    const unit = str(field(row, "unit")) || "each";
    const stock = num(field(row, "stock"));
    const sellByWeight = toYesNo(field(row, "sellByWeight"), false);
    // Minimum order amount is optional — a blank cell means the product can be ordered in any
    // amount, so only parse/validate it when the sheet actually specifies something.
    const minQuantityRaw = str(field(row, "minQuantity"));
    const minQuantity = sellByWeight && minQuantityRaw ? leadingNum(minQuantityRaw) : null;
    const imageUrl = str(field(row, "imageUrl")) || null;
    const salePriceRaw = str(field(row, "salePrice"));
    const salePrice = salePriceRaw ? num(field(row, "salePrice")) : null;
    const saleEndsAtRaw = field(row, "saleEndsAt");
    let saleEndsAt: Date | null = null;
    if (saleEndsAtRaw instanceof Date) saleEndsAt = saleEndsAtRaw;
    else if (str(saleEndsAtRaw)) {
      const parsed = new Date(str(saleEndsAtRaw));
      if (!isNaN(parsed.getTime())) saleEndsAt = parsed;
      else errors.push("Sale Ends At is not a valid date");
    }
    const isAvailable = toYesNo(field(row, "available"), true);

    if (!categoryName) errors.push("Category is required");
    if (!Number.isFinite(price) || price < 0) errors.push("Price must be a number 0 or more");
    if (!Number.isFinite(stock) || stock < 0) errors.push("Stock must be a whole number 0 or more");
    if (sellByWeight && !isWeightVolumeUnit(unit)) {
      errors.push("Sell By Weight is Yes but Unit isn't kg, g, L or ml");
    }
    if (sellByWeight && minQuantityRaw && (!Number.isFinite(minQuantity as number) || (minQuantity as number) < 1)) {
      errors.push("Min Quantity must be at least 1 when set (e.g. '100g' or '100') — or leave it blank to allow any amount");
    }
    if (salePrice !== null && (!Number.isFinite(salePrice) || salePrice < 0)) errors.push("Sale Price must be a number 0 or more");
    if (salePrice !== null && Number.isFinite(price) && salePrice >= price) errors.push("Sale Price must be less than Price");

    if (errors.length > 0) {
      results.push({ row: excelRow, name, status: "error", errors });
      continue;
    }

    // Resolve (or create) the category.
    const categoryKey = categoryName.toLowerCase();
    let categoryId = categoryCache.get(categoryKey);
    if (!categoryId) {
      const existing = await prisma.category.findFirst({ where: { name: { equals: categoryName, mode: "insensitive" } } });
      if (existing) {
        categoryId = existing.id;
      } else {
        const created = await prisma.category.create({ data: { name: categoryName, slug: await uniqueSlug(categoryName) } });
        categoryId = created.id;
      }
      categoryCache.set(categoryKey, categoryId);
    }

    const data = {
      name, description, price, unit, stock,
      sellByWeight, minQuantity,
      imageUrl, isAvailable, categoryId,
      salePrice, saleEndsAt,
    };

    const existingProduct = await prisma.product.findFirst({ where: { name: { equals: name, mode: "insensitive" } } });
    if (existingProduct) {
      await prisma.product.update({ where: { id: existingProduct.id }, data });
      results.push({ row: excelRow, name, status: "updated" });
    } else {
      await prisma.product.create({ data });
      results.push({ row: excelRow, name, status: "created" });
    }
  }

  const created = results.filter((r) => r.status === "created").length;
  const updated = results.filter((r) => r.status === "updated").length;
  const errorRows = results.filter((r) => r.status === "error");

  return NextResponse.json({ created, updated, errors: errorRows });
}
