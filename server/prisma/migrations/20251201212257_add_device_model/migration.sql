-- CreateTable
CREATE TABLE "Device" (
    "id" SERIAL NOT NULL,
    "mac" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "userId" TEXT NOT NULL,

    CONSTRAINT "Device_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Device_mac_key" ON "Device"("mac");

-- CreateIndex
CREATE INDEX "Device_userId_idx" ON "Device"("userId");

-- CreateIndex
CREATE INDEX "Device_mac_idx" ON "Device"("mac");

-- AddForeignKey
ALTER TABLE "Device" ADD CONSTRAINT "Device_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AlterTable DevicePosition: Drop mac column and add deviceId
ALTER TABLE "DevicePosition" DROP COLUMN "mac";

ALTER TABLE "DevicePosition" ADD COLUMN "deviceId" INTEGER NOT NULL;

-- CreateIndex
CREATE INDEX "DevicePosition_deviceId_timestamp_idx" ON "DevicePosition"("deviceId", "timestamp" DESC);

-- AddForeignKey
ALTER TABLE "DevicePosition" ADD CONSTRAINT "DevicePosition_deviceId_fkey" FOREIGN KEY ("deviceId") REFERENCES "Device"("id") ON DELETE CASCADE ON UPDATE CASCADE;