-- DropIndex
DROP INDEX "public"."Endpoint_name_key";

-- AlterTable
ALTER TABLE "Endpoint" ADD COLUMN     "lastScan" TIMESTAMP(3);
