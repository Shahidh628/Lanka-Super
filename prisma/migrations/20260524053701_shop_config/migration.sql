-- CreateTable
CREATE TABLE "ShopConfig" (
    "id" TEXT NOT NULL PRIMARY KEY DEFAULT 'default',
    "shopName" TEXT NOT NULL DEFAULT 'Smart Grocery Shop',
    "shopAddress" TEXT NOT NULL DEFAULT 'Negombo, Sri Lanka',
    "shopLat" REAL NOT NULL DEFAULT 7.2086,
    "shopLng" REAL NOT NULL DEFAULT 79.8358,
    "baseFee" REAL NOT NULL DEFAULT 100,
    "perKmRate" REAL NOT NULL DEFAULT 30,
    "minFee" REAL NOT NULL DEFAULT 150,
    "freeAboveKm" REAL,
    "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
