-- AlterTable
ALTER TABLE "board_posts" ADD COLUMN     "category" TEXT NOT NULL DEFAULT 'general';

-- CreateIndex
CREATE INDEX "board_posts_category_createdAt_idx" ON "board_posts"("category", "createdAt" DESC);
