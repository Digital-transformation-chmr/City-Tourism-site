-- CreateTable
CREATE TABLE "WhereToGo" (
    "id" SERIAL NOT NULL,
    "placeId" INTEGER NOT NULL,
    "order" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "WhereToGo_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Arcitect" (
    "id" SERIAL NOT NULL,
    "placeId" INTEGER NOT NULL,
    "order" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Arcitect_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "WhereToGo_placeId_key" ON "WhereToGo"("placeId");

-- CreateIndex
CREATE INDEX "WhereToGo_order_idx" ON "WhereToGo"("order");

-- CreateIndex
CREATE UNIQUE INDEX "Arcitect_placeId_key" ON "Arcitect"("placeId");

-- CreateIndex
CREATE INDEX "Arcitect_order_idx" ON "Arcitect"("order");

-- AddForeignKey
ALTER TABLE "WhereToGo" ADD CONSTRAINT "WhereToGo_placeId_fkey" FOREIGN KEY ("placeId") REFERENCES "Place"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Arcitect" ADD CONSTRAINT "Arcitect_placeId_fkey" FOREIGN KEY ("placeId") REFERENCES "Place"("id") ON DELETE CASCADE ON UPDATE CASCADE;
