-- AlterTable
ALTER TABLE "profile" ADD COLUMN "job_title" TEXT,
ADD COLUMN "phone" TEXT,
ADD COLUMN "avatar" BYTEA,
ADD COLUMN "avatar_type" TEXT,
ADD COLUMN "avatar_updated_at" TIMESTAMP(3);
