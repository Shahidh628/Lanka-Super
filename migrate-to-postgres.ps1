$ErrorActionPreference = "Stop"
$root = $PSScriptRoot
if (-not $root) { $root = (Get-Location).Path }

Write-Host "`n=== Migrate from SQLite to PostgreSQL (Neon) ===" -ForegroundColor Cyan
Write-Host "Project: $root`n" -ForegroundColor Gray

if (-not (Test-Path -LiteralPath (Join-Path $root "package.json"))) {
    Write-Host "ERROR: Not in smart-grocery folder" -ForegroundColor Red
    exit 1
}

# Ask for Neon connection string
Write-Host "Paste your Neon connection string and press Enter." -ForegroundColor Yellow
Write-Host "It should start with: postgresql://" -ForegroundColor Gray
Write-Host "Example: postgresql://user:pass@ep-xxx.aws.neon.tech/neondb?sslmode=require" -ForegroundColor Gray
Write-Host ""
$neonUrl = Read-Host "Connection string"

if (-not $neonUrl.StartsWith("postgresql://")) {
    Write-Host "ERROR: Must start with postgresql://" -ForegroundColor Red
    exit 1
}
if (-not $neonUrl.Contains("sslmode=require")) {
    Write-Host "WARNING: Adding ?sslmode=require to URL" -ForegroundColor Yellow
    if ($neonUrl.Contains("?")) {
        $neonUrl = $neonUrl + "&sslmode=require"
    } else {
        $neonUrl = $neonUrl + "?sslmode=require"
    }
}

$utf8NoBom = New-Object System.Text.UTF8Encoding($false)

# ===== Step 1: Update .env =====
Write-Host "`n[1/6] Updating .env..." -ForegroundColor Cyan
$envPath = Join-Path $root ".env"
if (Test-Path -LiteralPath $envPath) {
    $envContent = [System.IO.File]::ReadAllText($envPath)
    if ($envContent -match 'DATABASE_URL=') {
        $envContent = $envContent -replace 'DATABASE_URL=.*', "DATABASE_URL=`"$neonUrl`""
    } else {
        $envContent = "DATABASE_URL=`"$neonUrl`"`n" + $envContent
    }
    [System.IO.File]::WriteAllText($envPath, $envContent, $utf8NoBom)
} else {
    $newEnv = "DATABASE_URL=`"$neonUrl`"`nAUTH_SECRET=`"" + [System.Web.Security.Membership]::GeneratePassword(32, 0) + "`"`n"
    [System.IO.File]::WriteAllText($envPath, $newEnv, $utf8NoBom)
}
Write-Host "  OK .env updated" -ForegroundColor Green

# ===== Step 2: Update schema.prisma =====
Write-Host "`n[2/6] Switching Prisma to postgresql..." -ForegroundColor Cyan
$schemaPath = Join-Path $root "prisma\schema.prisma"
$schema = [System.IO.File]::ReadAllText($schemaPath)
$schema = $schema -replace 'provider = "sqlite"', 'provider = "postgresql"'
[System.IO.File]::WriteAllText($schemaPath, $schema, $utf8NoBom)
Write-Host "  OK schema.prisma updated" -ForegroundColor Green

# ===== Step 3: Delete old SQLite migrations =====
Write-Host "`n[3/6] Removing old SQLite migrations..." -ForegroundColor Cyan
$migDir = Join-Path $root "prisma\migrations"
if (Test-Path -LiteralPath $migDir) {
    Remove-Item -LiteralPath $migDir -Recurse -Force
    Write-Host "  OK removed prisma/migrations" -ForegroundColor Green
}

# ===== Step 4: Create new PostgreSQL migration =====
Write-Host "`n[4/6] Creating PostgreSQL migration (this connects to Neon)..." -ForegroundColor Cyan
Write-Host "  This may take 30-60 seconds. Watch for 'Applied migration'..." -ForegroundColor Gray
npx prisma migrate dev --name init_postgres --skip-seed

# ===== Step 5: Generate Prisma client =====
Write-Host "`n[5/6] Generating Prisma client..." -ForegroundColor Cyan
npx prisma generate

# ===== Step 6: Run all seeds =====
Write-Host "`n[6/6] Seeding database (users, products, categories, shop config)..." -ForegroundColor Cyan
npx prisma db seed

# Seed shop config
$shopSeed = @'
import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();
async function main() {
  await prisma.shopConfig.upsert({
    where: { id: "default" },
    update: {
      shopName: "Lanka Super",
      shopAddress: "Negombo, Sri Lanka",
      freeDeliveryAbove: 25000,
    },
    create: {
      id: "default",
      shopName: "Lanka Super",
      shopAddress: "Negombo, Sri Lanka",
      freeDeliveryAbove: 25000,
    },
  });
  console.log("Shop config seeded");
}
main().finally(() => prisma.$disconnect());
'@
$shopSeedPath = Join-Path $root "prisma\seed-shop-temp.ts"
[System.IO.File]::WriteAllText($shopSeedPath, $shopSeed, $utf8NoBom)
npx tsx $shopSeedPath
Remove-Item -LiteralPath $shopSeedPath -Force

# Fix emojis (Unicode-safe approach)
$emojiSeed = @'
import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();
const fixes: Record<string, string> = {
  vegetables: "\u{1F966}",
  fruits: "\u{1F34E}",
  dairy: "\u{1F95B}",
  grains: "\u{1F33E}",
  beverages: "\u{1F964}",
  snacks: "\u{1F36A}",
};
async function main() {
  for (const [slug, icon] of Object.entries(fixes)) {
    await prisma.category.updateMany({ where: { slug }, data: { icon } });
  }
  const all = await prisma.category.findMany();
  console.log("Categories with icons:");
  for (const c of all) console.log(`  ${c.slug}: ${c.icon}`);
}
main().finally(() => prisma.$disconnect());
'@
$emojiPath = Join-Path $root "prisma\fix-emojis-temp.ts"
[System.IO.File]::WriteAllText($emojiPath, $emojiSeed, $utf8NoBom)
npx tsx $emojiPath
Remove-Item -LiteralPath $emojiPath -Force

# Clear Next.js cache
$nextDir = Join-Path $root ".next"
if (Test-Path -LiteralPath $nextDir) { Remove-Item -LiteralPath $nextDir -Recurse -Force }

Write-Host "`n===========================================" -ForegroundColor Green
Write-Host "  POSTGRESQL MIGRATION COMPLETE!" -ForegroundColor Green
Write-Host "===========================================" -ForegroundColor Green
Write-Host "`nYour app is now connected to Neon (cloud PostgreSQL)" -ForegroundColor Yellow
Write-Host "`nTest it locally:" -ForegroundColor Cyan
Write-Host "  npm run dev" -ForegroundColor White
Write-Host "  Visit http://localhost:3000" -ForegroundColor White
Write-Host "  Login: admin@grocery.lk / admin123" -ForegroundColor White
Write-Host "`nIf everything works, we move to Phase 3 (GitHub + Vercel deploy)" -ForegroundColor Cyan