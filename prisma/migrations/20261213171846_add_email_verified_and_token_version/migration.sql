-- AlterTable
ALTER TABLE "User" ADD COLUMN     "emailVerifiedAt" TIMESTAMP(3),
ADD COLUMN     "tokenVersion" INTEGER NOT NULL DEFAULT 0;

-- Data migration: Google already verified the email of Google users.
-- Everyone else stays NULL (not verified).
UPDATE "User"
SET "emailVerifiedAt" = "createdAt"
WHERE "provider" = 'google';
