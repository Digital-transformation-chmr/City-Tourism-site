-- CreateTable
CREATE TABLE "TransportRoute" (
    "id" TEXT NOT NULL,
    "number" TEXT NOT NULL,
    "transportType" TEXT NOT NULL,
    "color" TEXT NOT NULL DEFAULT '#f59e0b',
    "path" JSONB NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TransportRoute_pkey" PRIMARY KEY ("id")
);
