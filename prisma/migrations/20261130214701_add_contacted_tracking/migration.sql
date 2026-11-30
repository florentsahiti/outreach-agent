-- AlterTable
ALTER TABLE "Post" ADD COLUMN     "contactedAt" TIMESTAMP(3),
ADD COLUMN     "contactedById" TEXT;

-- AddForeignKey
ALTER TABLE "Post" ADD CONSTRAINT "Post_contactedById_fkey" FOREIGN KEY ("contactedById") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;
