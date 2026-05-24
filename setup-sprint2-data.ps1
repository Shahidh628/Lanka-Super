# =============================================================
# Sprint 2 Part A: Database schema + 20 sample products
# Run from inside the smart-grocery folder
# =============================================================

$ErrorActionPreference = "Stop"

if (-not (Test-Path "package.json")) {
    Write-Host "ERROR: Run this from inside the smart-grocery folder!" -ForegroundColor Red
    Write-Host "Run: cd `$env:USERPROFILE\Desktop\smart-grocery" -ForegroundColor Yellow
    exit
}

Write-Host "`n>>> Sprint 2: Adding products, cart, and orders to schema..." -ForegroundColor Cyan

# Updated schema with all Sprint 2 models
$schema = @'
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "sqlite"
  url      = env("DATABASE_URL")
}

// ============ Sprint 1 ============
model User {
  id        String   @id @default(cuid())
  email     String   @unique
  password  String
  name      String
  phone     String?
  role      String   @default("CUSTOMER")
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
  customer        Customer?
  admin           Admin?
  deliveryPartner DeliveryPartner?
}

model Customer {
  id        String   @id @default(cuid())
  userId    String   @unique
  address   String?
  city      String?
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  createdAt DateTime @default(now())
  carts     Cart[]
  orders    Order[]
  addresses Address[]
}

model Admin {
  id        String   @id @default(cuid())
  userId    String   @unique
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  createdAt DateTime @default(now())
}

model DeliveryPartner {
  id            String   @id @default(cuid())
  userId        String   @unique
  vehicleType   String?
  licenseNumber String?
  isAvailable   Boolean  @default(true)
  currentLat    Float?
  currentLng    Float?
  user          User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  createdAt     DateTime @default(now())
}

// ============ Sprint 2 ============
model Category {
  id        String    @id @default(cuid())
  name      String    @unique
  slug      String    @unique
  icon      String?
  products  Product[]
  createdAt DateTime  @default(now())
}

model Product {
  id          String   @id @default(cuid())
  name        String
  description String?
  price       Float
  unit        String   @default("each")
  stock       Int      @default(0)
  imageUrl    String?
  isAvailable Boolean  @default(true)
  categoryId  String
  category    Category @relation(fields: [categoryId], references: [id])
  cartItems   CartItem[]
  orderItems  OrderItem[]
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt
}

model Cart {
  id         String     @id @default(cuid())
  customerId String     @unique
  customer   Customer   @relation(fields: [customerId], references: [id], onDelete: Cascade)
  items      CartItem[]
  createdAt  DateTime   @default(now())
  updatedAt  DateTime   @updatedAt
}

model CartItem {
  id        String   @id @default(cuid())
  cartId    String
  productId String
  quantity  Int      @default(1)
  cart      Cart     @relation(fields: [cartId], references: [id], onDelete: Cascade)
  product   Product  @relation(fields: [productId], references: [id], onDelete: Cascade)
  createdAt DateTime @default(now())
  @@unique([cartId, productId])
}

model Address {
  id         String   @id @default(cuid())
  customerId String
  fullName   String
  phone      String
  addressLine String
  city       String
  postalCode String?
  latitude   Float?
  longitude  Float?
  isDefault  Boolean  @default(false)
  customer   Customer @relation(fields: [customerId], references: [id], onDelete: Cascade)
  orders     Order[]
  createdAt  DateTime @default(now())
}

model Order {
  id              String   @id @default(cuid())
  orderNumber     String   @unique
  customerId      String
  addressId       String
  subtotal        Float
  deliveryFee     Float
  total           Float
  paymentMethod   String   // "COD" or "ONLINE"
  paymentStatus   String   @default("PENDING")  // PENDING, PAID, FAILED
  status          String   @default("PENDING")  // PENDING, CONFIRMED, PREPARING, OUT_FOR_DELIVERY, DELIVERED, CANCELLED
  customer        Customer @relation(fields: [customerId], references: [id])
  address         Address  @relation(fields: [addressId], references: [id])
  items           OrderItem[]
  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt
}

model OrderItem {
  id        String  @id @default(cuid())
  orderId   String
  productId String
  quantity  Int
  price     Float   // price at the time of order
  order     Order   @relation(fields: [orderId], references: [id], onDelete: Cascade)
  product   Product @relation(fields: [productId], references: [id])
}
'@
[System.IO.File]::WriteAllText("$PWD\prisma\schema.prisma", $schema)
Write-Host "Wrote prisma/schema.prisma" -ForegroundColor Green

# Updated seed with 20 products + categories
$seed = @'
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  // ===== Users (from Sprint 1) =====
  const adminPass = await bcrypt.hash("admin123", 10);
  const dpPass = await bcrypt.hash("delivery123", 10);

  await prisma.user.upsert({
    where: { email: "admin@grocery.lk" },
    update: {},
    create: {
      email: "admin@grocery.lk",
      password: adminPass,
      name: "Store Admin",
      role: "ADMIN",
      admin: { create: {} },
    },
  });

  await prisma.user.upsert({
    where: { email: "rider@grocery.lk" },
    update: {},
    create: {
      email: "rider@grocery.lk",
      password: dpPass,
      name: "Test Rider",
      phone: "0771234567",
      role: "DELIVERY_PARTNER",
      deliveryPartner: {
        create: { vehicleType: "Motorbike", licenseNumber: "DL-12345" },
      },
    },
  });

  console.log("Users seeded");

  // ===== Categories =====
  const categories = [
    { name: "Vegetables", slug: "vegetables", icon: "🥦" },
    { name: "Fruits", slug: "fruits", icon: "🍎" },
    { name: "Dairy & Eggs", slug: "dairy", icon: "🥛" },
    { name: "Grains & Rice", slug: "grains", icon: "🌾" },
    { name: "Beverages", slug: "beverages", icon: "🥤" },
    { name: "Snacks", slug: "snacks", icon: "🍪" },
  ];

  for (const cat of categories) {
    await prisma.category.upsert({
      where: { slug: cat.slug },
      update: {},
      create: cat,
    });
  }
  console.log("Categories seeded");

  // ===== Products =====
  const veg = await prisma.category.findUnique({ where: { slug: "vegetables" } });
  const fruits = await prisma.category.findUnique({ where: { slug: "fruits" } });
  const dairy = await prisma.category.findUnique({ where: { slug: "dairy" } });
  const grains = await prisma.category.findUnique({ where: { slug: "grains" } });
  const beverages = await prisma.category.findUnique({ where: { slug: "beverages" } });
  const snacks = await prisma.category.findUnique({ where: { slug: "snacks" } });

  const products = [
    // Vegetables
    { name: "Fresh Tomatoes", description: "Locally grown red tomatoes", price: 250, unit: "kg", stock: 50, imageUrl: "https://images.unsplash.com/photo-1582284540020-8acbe03f4924?w=400", categoryId: veg!.id },
    { name: "Green Carrots", description: "Crunchy fresh carrots", price: 180, unit: "kg", stock: 40, imageUrl: "https://images.unsplash.com/photo-1598170845058-32b9d6a5da37?w=400", categoryId: veg!.id },
    { name: "Onions", description: "Big red onions", price: 220, unit: "kg", stock: 60, imageUrl: "https://images.unsplash.com/photo-1620574387735-3624d75b2dbc?w=400", categoryId: veg!.id },
    { name: "Potatoes", description: "Fresh local potatoes", price: 200, unit: "kg", stock: 80, imageUrl: "https://images.unsplash.com/photo-1518977676601-b53f82aba655?w=400", categoryId: veg!.id },

    // Fruits
    { name: "Bananas", description: "Sweet ripe bananas", price: 150, unit: "kg", stock: 70, imageUrl: "https://images.unsplash.com/photo-1571771894821-ce9b6c11b08e?w=400", categoryId: fruits!.id },
    { name: "Apples", description: "Crispy red apples", price: 600, unit: "kg", stock: 35, imageUrl: "https://images.unsplash.com/photo-1568702846914-96b305d2aaeb?w=400", categoryId: fruits!.id },
    { name: "Oranges", description: "Juicy sweet oranges", price: 400, unit: "kg", stock: 40, imageUrl: "https://images.unsplash.com/photo-1611080626919-7cf5a9dbab12?w=400", categoryId: fruits!.id },
    { name: "Mangoes", description: "Sweet Karthakolomban mangoes", price: 500, unit: "kg", stock: 25, imageUrl: "https://images.unsplash.com/photo-1553279768-865429fa0078?w=400", categoryId: fruits!.id },

    // Dairy
    { name: "Fresh Milk 1L", description: "Pasteurized cow milk", price: 320, unit: "bottle", stock: 30, imageUrl: "https://images.unsplash.com/photo-1550583724-b2692b85b150?w=400", categoryId: dairy!.id },
    { name: "Eggs (10 pack)", description: "Farm fresh eggs", price: 450, unit: "pack", stock: 25, imageUrl: "https://images.unsplash.com/photo-1582722872445-44dc5f7e3c8f?w=400", categoryId: dairy!.id },
    { name: "Yogurt Cup", description: "Set yogurt 80g", price: 80, unit: "cup", stock: 50, imageUrl: "https://images.unsplash.com/photo-1488477181946-6428a0291777?w=400", categoryId: dairy!.id },
    { name: "Butter 200g", description: "Salted butter", price: 750, unit: "pack", stock: 20, imageUrl: "https://images.unsplash.com/photo-1589985270826-4b7bb135bc9d?w=400", categoryId: dairy!.id },

    // Grains
    { name: "White Rice 5kg", description: "Premium Samba rice", price: 1450, unit: "bag", stock: 40, imageUrl: "https://images.unsplash.com/photo-1586201375761-83865001e31c?w=400", categoryId: grains!.id },
    { name: "Red Rice 5kg", description: "Healthy unpolished red rice", price: 1650, unit: "bag", stock: 30, imageUrl: "https://images.unsplash.com/photo-1604329760661-e71dc83f8f26?w=400", categoryId: grains!.id },
    { name: "Wheat Flour 1kg", description: "All-purpose wheat flour", price: 320, unit: "pack", stock: 50, imageUrl: "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=400", categoryId: grains!.id },
    { name: "Red Lentils (Dhal) 500g", description: "Sri Lankan red lentils", price: 380, unit: "pack", stock: 45, imageUrl: "https://images.unsplash.com/photo-1612257999756-b51d9b65a9bf?w=400", categoryId: grains!.id },

    // Beverages
    { name: "Ceylon Tea 200g", description: "Premium black tea", price: 550, unit: "pack", stock: 35, imageUrl: "https://images.unsplash.com/photo-1597481499750-3e6b22637e12?w=400", categoryId: beverages!.id },
    { name: "Coca-Cola 1.5L", description: "Soft drink bottle", price: 380, unit: "bottle", stock: 40, imageUrl: "https://images.unsplash.com/photo-1622483767028-3f66f32aef97?w=400", categoryId: beverages!.id },

    // Snacks
    { name: "Cream Crackers", description: "Munchee cream crackers 190g", price: 180, unit: "pack", stock: 60, imageUrl: "https://images.unsplash.com/photo-1558961363-fa8fdf82db35?w=400", categoryId: snacks!.id },
    { name: "Chocolate Biscuits", description: "Maliban chocolate cream", price: 220, unit: "pack", stock: 55, imageUrl: "https://images.unsplash.com/photo-1499636136210-6f4ee915583e?w=400", categoryId: snacks!.id },
  ];

  for (const p of products) {
    const existing = await prisma.product.findFirst({ where: { name: p.name } });
    if (!existing) {
      await prisma.product.create({ data: p });
    }
  }
  console.log(`Seeded ${products.length} products`);

  console.log("\n=== SEED COMPLETE ===");
  console.log("Admin: admin@grocery.lk / admin123");
  console.log("Rider: rider@grocery.lk / delivery123");
}

main().catch(e => { console.error(e); process.exit(1); }).finally(() => prisma.$disconnect());
'@
[System.IO.File]::WriteAllText("$PWD\prisma\seed.ts", $seed)
Write-Host "Wrote prisma/seed.ts" -ForegroundColor Green

Write-Host "`n>>> Running migration..." -ForegroundColor Cyan
npx prisma migrate dev --name sprint2_products_cart_orders

Write-Host "`n>>> Generating Prisma client..." -ForegroundColor Cyan
npx prisma generate

Write-Host "`n>>> Seeding products..." -ForegroundColor Cyan
npx prisma db seed

Write-Host "`n============================================" -ForegroundColor Green
Write-Host "  PART A COMPLETE!" -ForegroundColor Green
Write-Host "============================================" -ForegroundColor Green
Write-Host "Database has: 6 categories + 20 products" -ForegroundColor Yellow
Write-Host "`nNow run setup-sprint2-pages.ps1 for the pages" -ForegroundColor Cyan
