-- AlterTable
ALTER TABLE "Search" ADD COLUMN     "analyzedAt" TIMESTAMP(3);

-- Searches from before background analysis ran everything in one request, so they're finished.
UPDATE "Search" SET "analyzedAt" = "createdAt" WHERE "analyzedAt" IS NULL;
