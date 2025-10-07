-- CreateTable
CREATE TABLE "Endpoint" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "lastSeen" TIMESTAMP(3),
    "online" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "Endpoint_pkey" PRIMARY KEY ("id")
);
