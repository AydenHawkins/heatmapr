/*
  Warnings:

  - Added the required column `userId` to the `Endpoint` table without a default value. This is not possible if the table is not empty.
  - Added the required column `userId` to the `FloorPlan` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "DevicePosition" ADD COLUMN     "floorPlanId" INTEGER;

-- AlterTable
ALTER TABLE "Endpoint" ADD COLUMN     "userId" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "FloorPlan" ADD COLUMN     "userId" TEXT NOT NULL;

-- CreateIndex
CREATE INDEX "DevicePosition_floorPlanId_idx" ON "DevicePosition"("floorPlanId");

-- CreateIndex
CREATE INDEX "Endpoint_userId_idx" ON "Endpoint"("userId");

-- CreateIndex
CREATE INDEX "FloorPlan_userId_idx" ON "FloorPlan"("userId");

-- AddForeignKey
ALTER TABLE "Endpoint" ADD CONSTRAINT "Endpoint_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DevicePosition" ADD CONSTRAINT "DevicePosition_floorPlanId_fkey" FOREIGN KEY ("floorPlanId") REFERENCES "FloorPlan"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FloorPlan" ADD CONSTRAINT "FloorPlan_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
