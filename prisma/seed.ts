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
  // A full Sri Lankan supermarket-style category set (inspired by Kapruka / Lassana
  // grocery sections). imageUrl is used for the category tiles instead of emoji icons.
  const categories = [
    { name: "Vegetables", slug: "vegetables", imageUrl: "https://images.unsplash.com/photo-1540420773420-3366772f4999?w=400" },
    { name: "Fruits", slug: "fruits", imageUrl: "https://images.unsplash.com/photo-1619566636858-adf3ef46400b?w=400" },
    { name: "Dairy & Eggs", slug: "dairy", imageUrl: "https://images.unsplash.com/photo-1550583724-b2692b85b150?w=400" },
    { name: "Grains & Rice", slug: "grains", imageUrl: "https://images.unsplash.com/photo-1586201375761-83865001e31c?w=400" },
    { name: "Beverages", slug: "beverages", imageUrl: "https://images.unsplash.com/photo-1595981267035-7b04ca84a82d?w=400" },
    { name: "Snacks", slug: "snacks", imageUrl: "https://images.unsplash.com/photo-1621939514649-280e2ee25f60?w=400" },
    { name: "Spices & Condiments", slug: "spices-condiments", imageUrl: "https://images.unsplash.com/photo-1596040033229-a9821ebd058d?w=400" },
    { name: "Meat, Fish & Seafood", slug: "meat-seafood", imageUrl: "https://images.unsplash.com/photo-1607623814075-e51df1bdc82f?w=400" },
    { name: "Bakery", slug: "bakery", imageUrl: "https://images.unsplash.com/photo-1509440159596-0249088772ff?w=400" },
    { name: "Frozen Foods", slug: "frozen-foods", imageUrl: "https://images.unsplash.com/photo-1601000937972-b4dc8dbb4c8a?w=400" },
    { name: "Noodles, Pasta & Canned Food", slug: "canned-packaged", imageUrl: "https://images.unsplash.com/photo-1584735175315-9d5df23860e6?w=400" },
    { name: "Household & Cleaning", slug: "household-cleaning", imageUrl: "https://images.unsplash.com/photo-1585421514738-01798e348b17?w=400" },
    { name: "Personal Care & Beauty", slug: "personal-care", imageUrl: "https://images.unsplash.com/photo-1556228720-195a672e8a03?w=400" },
    { name: "Baby Care", slug: "baby-care", imageUrl: "https://images.unsplash.com/photo-1555252333-9f8e92e65df9?w=400" },
    { name: "Health & Wellness", slug: "health-wellness", imageUrl: "https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=400" },
  ];

  for (const cat of categories) {
    await prisma.category.upsert({
      where: { slug: cat.slug },
      update: { imageUrl: cat.imageUrl },
      create: cat,
    });
  }
  console.log("Categories seeded");

  // ===== Products =====
  const cat = async (slug: string) => (await prisma.category.findUnique({ where: { slug } }))!;
  const veg = await cat("vegetables");
  const fruits = await cat("fruits");
  const dairy = await cat("dairy");
  const grains = await cat("grains");
  const beverages = await cat("beverages");
  const snacks = await cat("snacks");
  const spices = await cat("spices-condiments");
  const meat = await cat("meat-seafood");
  const bakery = await cat("bakery");
  const frozen = await cat("frozen-foods");
  const canned = await cat("canned-packaged");
  const household = await cat("household-cleaning");
  const personalCare = await cat("personal-care");
  const babyCare = await cat("baby-care");
  const health = await cat("health-wellness");

  const products = [
    // Vegetables
    { name: "Fresh Tomatoes", description: "Locally grown red tomatoes", price: 250, unit: "kg", stock: 50, imageUrl: "https://images.unsplash.com/photo-1582284540020-8acbe03f4924?w=400", categoryId: veg.id },
    { name: "Green Carrots", description: "Crunchy fresh carrots", price: 180, unit: "kg", stock: 40, imageUrl: "https://images.unsplash.com/photo-1598170845058-32b9d6a5da37?w=400", categoryId: veg.id },
    { name: "Onions", description: "Big red onions", price: 220, unit: "kg", stock: 60, imageUrl: "https://images.unsplash.com/photo-1620574387735-3624d75b2dbc?w=400", categoryId: veg.id },
    { name: "Potatoes", description: "Fresh local potatoes", price: 200, unit: "kg", stock: 80, imageUrl: "https://images.unsplash.com/photo-1518977676601-b53f82aba655?w=400", categoryId: veg.id },

    // Fruits
    { name: "Bananas", description: "Sweet ripe bananas", price: 150, unit: "kg", stock: 70, imageUrl: "https://images.unsplash.com/photo-1571771894821-ce9b6c11b08e?w=400", categoryId: fruits.id },
    { name: "Apples", description: "Crispy red apples", price: 600, unit: "kg", stock: 35, imageUrl: "https://images.unsplash.com/photo-1568702846914-96b305d2aaeb?w=400", categoryId: fruits.id },
    { name: "Oranges", description: "Juicy sweet oranges", price: 400, unit: "kg", stock: 40, imageUrl: "https://images.unsplash.com/photo-1611080626919-7cf5a9dbab12?w=400", categoryId: fruits.id },
    { name: "Mangoes", description: "Sweet Karthakolomban mangoes", price: 500, unit: "kg", stock: 25, imageUrl: "https://images.unsplash.com/photo-1553279768-865429fa0078?w=400", categoryId: fruits.id },

    // Dairy
    { name: "Fresh Milk 1L", description: "Pasteurized cow milk", price: 320, unit: "bottle", stock: 30, imageUrl: "https://images.unsplash.com/photo-1550583724-b2692b85b150?w=400", categoryId: dairy.id },
    { name: "Eggs (10 pack)", description: "Farm fresh eggs", price: 450, unit: "pack", stock: 25, imageUrl: "https://images.unsplash.com/photo-1582722872445-44dc5f7e3c8f?w=400", categoryId: dairy.id },
    { name: "Yogurt Cup", description: "Set yogurt 80g", price: 80, unit: "cup", stock: 50, imageUrl: "https://images.unsplash.com/photo-1488477181946-6428a0291777?w=400", categoryId: dairy.id },
    { name: "Butter 200g", description: "Salted butter", price: 750, unit: "pack", stock: 20, imageUrl: "https://images.unsplash.com/photo-1589985270826-4b7bb135bc9d?w=400", categoryId: dairy.id },

    // Grains
    { name: "White Rice 5kg", description: "Premium Samba rice", price: 1450, unit: "bag", stock: 40, imageUrl: "https://images.unsplash.com/photo-1586201375761-83865001e31c?w=400", categoryId: grains.id },
    { name: "Red Rice 5kg", description: "Healthy unpolished red rice", price: 1650, unit: "bag", stock: 30, imageUrl: "https://images.unsplash.com/photo-1604329760661-e71dc83f8f26?w=400", categoryId: grains.id },
    { name: "Wheat Flour 1kg", description: "All-purpose wheat flour", price: 320, unit: "pack", stock: 50, imageUrl: "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=400", categoryId: grains.id },
    { name: "Red Lentils (Dhal) 500g", description: "Sri Lankan red lentils", price: 380, unit: "pack", stock: 45, imageUrl: "https://images.unsplash.com/photo-1610725664285-7c57e6eeac3f?w=400", categoryId: grains.id },

    // Beverages
    { name: "Ceylon Tea 200g", description: "Premium black tea", price: 550, unit: "pack", stock: 35, imageUrl: "https://images.unsplash.com/photo-1597481499750-3e6b22637e12?w=400", categoryId: beverages.id },
    { name: "Coca-Cola 1.5L", description: "Soft drink bottle", price: 380, unit: "bottle", stock: 40, imageUrl: "https://images.unsplash.com/photo-1622483767028-3f66f32aef97?w=400", categoryId: beverages.id },
    { name: "Bottled Drinking Water 1.5L", description: "Purified drinking water", price: 120, unit: "bottle", stock: 100, imageUrl: "https://images.unsplash.com/photo-1560023907-5f339617ea30?w=400", categoryId: beverages.id },
    { name: "Orange Juice 1L", description: "100% fruit juice, no added sugar", price: 480, unit: "bottle", stock: 30, imageUrl: "https://images.unsplash.com/photo-1613478223719-2ab802602423?w=400", categoryId: beverages.id },

    // Snacks
    { name: "Cream Crackers", description: "Munchee cream crackers 190g", price: 180, unit: "pack", stock: 60, imageUrl: "https://images.unsplash.com/photo-1558961363-fa8fdf82db35?w=400", categoryId: snacks.id },
    { name: "Chocolate Biscuits", description: "Maliban chocolate cream", price: 220, unit: "pack", stock: 55, imageUrl: "https://images.unsplash.com/photo-1499636136210-6f4ee915583e?w=400", categoryId: snacks.id },
    { name: "Potato Chips 100g", description: "Crispy salted potato chips", price: 250, unit: "pack", stock: 45, imageUrl: "https://images.unsplash.com/photo-1566478989037-eec170784d0b?w=400", categoryId: snacks.id },
    { name: "Mixed Nuts 200g", description: "Roasted mixed nuts", price: 650, unit: "pack", stock: 25, imageUrl: "https://images.unsplash.com/photo-1599599810769-bcde5a160d32?w=400", categoryId: snacks.id },

    // Spices & Condiments
    { name: "Chili Powder 250g", description: "Roasted red chili powder", price: 320, unit: "pack", stock: 40, imageUrl: "https://images.unsplash.com/photo-1583119022894-919a68a3d0e3?w=400", categoryId: spices.id },
    { name: "Turmeric Powder 100g", description: "Pure turmeric powder", price: 150, unit: "pack", stock: 50, imageUrl: "https://images.unsplash.com/photo-1615485500834-bc10199bc727?w=400", categoryId: spices.id },
    { name: "Roasted Curry Powder 250g", description: "Traditional Sri Lankan curry powder", price: 380, unit: "pack", stock: 35, imageUrl: "https://images.unsplash.com/photo-1596040033229-a9821ebd058d?w=400", categoryId: spices.id },
    { name: "Cinnamon Sticks 50g", description: "Premium Ceylon cinnamon", price: 280, unit: "pack", stock: 30, imageUrl: "https://images.unsplash.com/photo-1611005604959-e30dc09d5745?w=400", categoryId: spices.id },

    // Meat, Fish & Seafood
    { name: "Chicken Breast 1kg", description: "Fresh boneless chicken breast", price: 950, unit: "kg", stock: 25, imageUrl: "https://images.unsplash.com/photo-1604503468506-a8da13d82791?w=400", categoryId: meat.id },
    { name: "Chicken Drumsticks 1kg", description: "Fresh chicken drumsticks", price: 850, unit: "kg", stock: 25, imageUrl: "https://images.unsplash.com/photo-1587593810167-a84920ea0781?w=400", categoryId: meat.id },
    { name: "Fresh Prawns 500g", description: "Cleaned and deveined prawns", price: 1200, unit: "pack", stock: 15, imageUrl: "https://images.unsplash.com/photo-1565680018434-b513d5e5fd47?w=400", categoryId: meat.id },
    { name: "Tuna Fish 1kg", description: "Fresh whole tuna, cleaned", price: 900, unit: "kg", stock: 20, imageUrl: "https://images.unsplash.com/photo-1544943910-4c1dc44aab44?w=400", categoryId: meat.id },

    // Bakery
    { name: "White Bread Loaf", description: "Soft sandwich bread", price: 180, unit: "loaf", stock: 40, imageUrl: "https://images.unsplash.com/photo-1509440159596-0249088772ff?w=400", categoryId: bakery.id },
    { name: "Whole Wheat Bread", description: "Healthy whole wheat loaf", price: 220, unit: "loaf", stock: 30, imageUrl: "https://images.unsplash.com/photo-1598373182133-52452f7691ef?w=400", categoryId: bakery.id },
    { name: "Fish Buns (6 pack)", description: "Sri Lankan style fish buns", price: 240, unit: "pack", stock: 35, imageUrl: "https://images.unsplash.com/photo-1509365465985-25d11c17e812?w=400", categoryId: bakery.id },
    { name: "Butter Cake Slice", description: "Freshly baked butter cake", price: 150, unit: "piece", stock: 30, imageUrl: "https://images.unsplash.com/photo-1508737027454-e6454ef45afd?w=400", categoryId: bakery.id },

    // Frozen Foods
    { name: "Frozen Mixed Vegetables 500g", description: "Ready-to-cook mixed vegetables", price: 380, unit: "pack", stock: 30, imageUrl: "https://images.unsplash.com/photo-1601000937972-b4dc8dbb4c8a?w=400", categoryId: frozen.id },
    { name: "Frozen Chicken Sausages 400g", description: "Ready-to-cook chicken sausages", price: 450, unit: "pack", stock: 25, imageUrl: "https://images.unsplash.com/photo-1601924582970-9238bcb495d9?w=400", categoryId: frozen.id },
    { name: "Frozen French Fries 1kg", description: "Crispy frozen potato fries", price: 520, unit: "pack", stock: 30, imageUrl: "https://images.unsplash.com/photo-1541592106381-b31e9677c0e5?w=400", categoryId: frozen.id },
    { name: "Frozen Fish Fillets 500g", description: "Boneless frozen fish fillets", price: 650, unit: "pack", stock: 20, imageUrl: "https://images.unsplash.com/photo-1544943910-4c1dc44aab44?w=400", categoryId: frozen.id },

    // Noodles, Pasta & Canned Food
    { name: "Instant Noodles (5 pack)", description: "Quick-cook instant noodles", price: 350, unit: "pack", stock: 60, imageUrl: "https://images.unsplash.com/photo-1612929633738-8fe44f7ec841?w=400", categoryId: canned.id },
    { name: "Spaghetti Pasta 500g", description: "Durum wheat spaghetti", price: 280, unit: "pack", stock: 45, imageUrl: "https://images.unsplash.com/photo-1551462147-37885acc36f1?w=400", categoryId: canned.id },
    { name: "Canned Tuna 185g", description: "Tuna chunks in oil", price: 320, unit: "can", stock: 50, imageUrl: "https://images.unsplash.com/photo-1584735175315-9d5df23860e6?w=400", categoryId: canned.id },
    { name: "Canned Baked Beans 220g", description: "Baked beans in tomato sauce", price: 280, unit: "can", stock: 40, imageUrl: "https://images.unsplash.com/photo-1584734283892-6c88134e19e5?w=400", categoryId: canned.id },

    // Household & Cleaning
    { name: "Dishwashing Liquid 500ml", description: "Grease-cutting dish soap", price: 320, unit: "bottle", stock: 40, imageUrl: "https://images.unsplash.com/photo-1585421514738-01798e348b17?w=400", categoryId: household.id },
    { name: "Laundry Detergent Powder 1kg", description: "Deep-clean laundry powder", price: 480, unit: "pack", stock: 35, imageUrl: "https://images.unsplash.com/photo-1621244218567-4be8f5a3c8b8?w=400", categoryId: household.id },
    { name: "All-Purpose Cleaner 500ml", description: "Multi-surface cleaning spray", price: 380, unit: "bottle", stock: 30, imageUrl: "https://images.unsplash.com/photo-1563453392212-326f5e854473?w=400", categoryId: household.id },
    { name: "Toilet Tissue (6 rolls)", description: "Soft 2-ply toilet tissue", price: 450, unit: "pack", stock: 50, imageUrl: "https://images.unsplash.com/photo-1584556812952-905ffd0c611a?w=400", categoryId: household.id },

    // Personal Care & Beauty
    { name: "Shampoo 400ml", description: "Nourishing hair shampoo", price: 550, unit: "bottle", stock: 35, imageUrl: "https://images.unsplash.com/photo-1556228720-195a672e8a03?w=400", categoryId: personalCare.id },
    { name: "Bathing Soap (3 pack)", description: "Moisturizing bath soap", price: 250, unit: "pack", stock: 60, imageUrl: "https://images.unsplash.com/photo-1600857062241-98e5dba7f214?w=400", categoryId: personalCare.id },
    { name: "Toothpaste 150g", description: "Cavity protection toothpaste", price: 320, unit: "tube", stock: 55, imageUrl: "https://images.unsplash.com/photo-1571781926291-c477ebfd024b?w=400", categoryId: personalCare.id },
    { name: "Body Lotion 200ml", description: "Daily moisturizing body lotion", price: 480, unit: "bottle", stock: 30, imageUrl: "https://images.unsplash.com/photo-1620916566398-39f1143ab7be?w=400", categoryId: personalCare.id },

    // Baby Care
    { name: "Baby Diapers (Size M, 30pcs)", description: "Soft, absorbent baby diapers", price: 1450, unit: "pack", stock: 25, imageUrl: "https://images.unsplash.com/photo-1555252333-9f8e92e65df9?w=400", categoryId: babyCare.id },
    { name: "Baby Wipes (80pcs)", description: "Gentle fragrance-free wipes", price: 380, unit: "pack", stock: 40, imageUrl: "https://images.unsplash.com/photo-1519689680058-324335c77eba?w=400", categoryId: babyCare.id },
    { name: "Baby Formula Milk 400g", description: "Infant nutrition formula", price: 1650, unit: "tin", stock: 20, imageUrl: "https://images.unsplash.com/photo-1600002375693-3591678a01dc?w=400", categoryId: babyCare.id },
    { name: "Baby Shampoo 200ml", description: "Tear-free baby shampoo", price: 520, unit: "bottle", stock: 25, imageUrl: "https://images.unsplash.com/photo-1584362917165-526a968579e8?w=400", categoryId: babyCare.id },

    // Health & Wellness
    { name: "Multivitamin Tablets (30ct)", description: "Daily multivitamin supplement", price: 850, unit: "bottle", stock: 30, imageUrl: "https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=400", categoryId: health.id },
    { name: "Paracetamol Tablets (10ct)", description: "Pain and fever relief", price: 120, unit: "strip", stock: 80, imageUrl: "https://images.unsplash.com/photo-1587854692152-cbe660dbde88?w=400", categoryId: health.id },
    { name: "Hand Sanitizer 250ml", description: "70% alcohol hand sanitizer", price: 280, unit: "bottle", stock: 60, imageUrl: "https://images.unsplash.com/photo-1584483720412-ce931f4aefa8?w=400", categoryId: health.id },
    { name: "Face Masks (10 pack)", description: "3-ply disposable face masks", price: 350, unit: "pack", stock: 70, imageUrl: "https://images.unsplash.com/photo-1584634731339-252c581abfc5?w=400", categoryId: health.id },
  ];

  for (const p of products) {
    const existing = await prisma.product.findFirst({ where: { name: p.name } });
    if (!existing) {
      await prisma.product.create({ data: p });
    }
  }
  console.log(`Seeded ${products.length} products across ${categories.length} categories`);

  console.log("\n=== SEED COMPLETE ===");
  console.log("Admin: admin@grocery.lk / admin123");
  console.log("Rider: rider@grocery.lk / delivery123");
}

main().catch(e => { console.error(e); process.exit(1); }).finally(() => prisma.$disconnect());
