-- AlterTable
ALTER TABLE "OrderItem" ADD COLUMN     "unitLabel" TEXT;

-- AlterTable
ALTER TABLE "Product" ADD COLUMN     "sellByWeight" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "stepSize" INTEGER;
