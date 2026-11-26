-- Add banner to User (additive)
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "banner" TEXT;
