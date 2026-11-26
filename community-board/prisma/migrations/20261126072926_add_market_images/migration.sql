-- CreateTable
CREATE TABLE "market_listings" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "vesselType" TEXT NOT NULL DEFAULT 'powerboat',
    "manufacturer" TEXT NOT NULL,
    "modelYear" INTEGER NOT NULL,
    "lengthFt" INTEGER NOT NULL DEFAULT 24,
    "engineSpec" TEXT NOT NULL,
    "engineHours" INTEGER NOT NULL DEFAULT 0,
    "marinaLocation" TEXT NOT NULL,
    "priceManwon" INTEGER NOT NULL,
    "sellerType" TEXT NOT NULL DEFAULT 'private',
    "hasRegistryDoc" BOOLEAN NOT NULL DEFAULT true,
    "hasInspectionDoc" BOOLEAN NOT NULL DEFAULT true,
    "hasTrailer" BOOLEAN NOT NULL DEFAULT false,
    "imageUrls" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "description" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'AVAILABLE',
    "authorId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "market_listings_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "market_listings_vesselType_createdAt_idx" ON "market_listings"("vesselType", "createdAt" DESC);

-- CreateIndex
CREATE INDEX "market_listings_createdAt_idx" ON "market_listings"("createdAt" DESC);

-- AddForeignKey
ALTER TABLE "market_listings" ADD CONSTRAINT "market_listings_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
