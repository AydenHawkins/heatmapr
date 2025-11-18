/*
  Warnings:

  - You are about to drop the column `location` on the `Endpoint` table. All the data in the column will be lost.
  - You are about to drop the column `timestamp` on the `Scan` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[name]` on the table `Endpoint` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `piTimestamp` to the `Scan` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE "public"."Reading" DROP CONSTRAINT "Reading_scanId_fkey";

-- DropForeignKey
ALTER TABLE "public"."Scan" DROP CONSTRAINT "Scan_endpointId_fkey";

-- AlterTable
ALTER TABLE "Endpoint" DROP COLUMN "location",
ADD COLUMN     "x" DOUBLE PRECISION,
ADD COLUMN     "y" DOUBLE PRECISION,
ADD COLUMN     "z" DOUBLE PRECISION DEFAULT 0.0;

-- AlterTable
ALTER TABLE "Scan" DROP COLUMN "timestamp",
ADD COLUMN     "piTimestamp" TIMESTAMP(3) NOT NULL;

-- CreateTable
CREATE TABLE "DevicePosition" (
    "id" SERIAL NOT NULL,
    "mac" TEXT NOT NULL,
    "x" DOUBLE PRECISION NOT NULL,
    "y" DOUBLE PRECISION NOT NULL,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "endpointIds" INTEGER[],

    CONSTRAINT "DevicePosition_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FloorPlan" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "imageUrl" TEXT NOT NULL,
    "heightMeters" DOUBLE PRECISION NOT NULL,
    "widthMeters" DOUBLE PRECISION NOT NULL,
    "heightPixels" INTEGER NOT NULL,
    "widthPixels" INTEGER NOT NULL,
    "pixelsPerMeter" DOUBLE PRECISION NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FloorPlan_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "DevicePosition_mac_timestamp_idx" ON "DevicePosition"("mac", "timestamp" DESC);

-- CreateIndex
CREATE INDEX "DevicePosition_timestamp_idx" ON "DevicePosition"("timestamp");

-- CreateIndex
CREATE INDEX "FloorPlan_isActive_idx" ON "FloorPlan"("isActive");

-- CreateIndex
CREATE UNIQUE INDEX "Endpoint_name_key" ON "Endpoint"("name");

-- CreateIndex
CREATE INDEX "Endpoint_isActive_isOnline_idx" ON "Endpoint"("isActive", "isOnline");

-- CreateIndex
CREATE INDEX "Reading_mac_localTime_idx" ON "Reading"("mac", "localTime");

-- CreateIndex
CREATE INDEX "Reading_scanId_idx" ON "Reading"("scanId");

-- CreateIndex
CREATE INDEX "Scan_endpointId_createdAt_idx" ON "Scan"("endpointId", "createdAt");

-- AddForeignKey
ALTER TABLE "Scan" ADD CONSTRAINT "Scan_endpointId_fkey" FOREIGN KEY ("endpointId") REFERENCES "Endpoint"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Reading" ADD CONSTRAINT "Reading_scanId_fkey" FOREIGN KEY ("scanId") REFERENCES "Scan"("id") ON DELETE CASCADE ON UPDATE CASCADE;
