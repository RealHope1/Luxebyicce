-- AlterTable
ALTER TABLE "Profile" ADD COLUMN "supabaseId" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "Profile_supabaseId_key" ON "Profile"("supabaseId");
