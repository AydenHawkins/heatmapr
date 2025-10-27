/*
  Warnings:

  - A unique constraint covering the columns `[apiKey]` on the table `Endpoint` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `apiKey` to the `Endpoint` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "Endpoint" ADD COLUMN     "apiKey" TEXT NOT NULL,
ADD COLUMN     "isActive" BOOLEAN NOT NULL DEFAULT true;

-- CreateIndex
CREATE UNIQUE INDEX "Endpoint_apiKey_key" ON "Endpoint"("apiKey");
