import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();
async function main() {
  await prisma.shopConfig.upsert({
    where: { id: "default" },
    update: {},
    create: { id: "default" },
  });
  console.log("Shop config initialized: Negombo, Rs.100 base + Rs.30/km, min Rs.150");
}
main().finally(() => prisma.$disconnect());