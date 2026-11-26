-- AlterTable
ALTER TABLE "board_posts" ADD COLUMN     "imageUrls" TEXT[] DEFAULT ARRAY[]::TEXT[];

-- AlterTable
ALTER TABLE "users" ADD COLUMN     "activeRegion" TEXT,
ADD COLUMN     "businessLicenseUrl" TEXT,
ADD COLUMN     "businessRegNo" TEXT,
ADD COLUMN     "dealerAppliedAt" TIMESTAMP(3),
ADD COLUMN     "dealerStatus" TEXT NOT NULL DEFAULT 'NONE',
ADD COLUMN     "phone" TEXT;
