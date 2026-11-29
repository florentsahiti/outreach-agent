-- AlterTable
ALTER TABLE "Search" ADD COLUMN     "failedSources" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "usedSample" BOOLEAN NOT NULL DEFAULT false;
