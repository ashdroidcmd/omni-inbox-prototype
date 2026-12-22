-- Turns the single-business database into a multi-tenant one.
-- Existing rows are moved into the first tenant, TorqueBay.

-- CreateTable
CREATE TABLE "tenant" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "tenant_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "tenant_slug_key" ON "tenant"("slug");

INSERT INTO "tenant" ("id", "name", "slug")
SELECT 'tenant-torquebay', 'TorqueBay Auto Repair', 'torquebay'
WHERE EXISTS (SELECT 1 FROM "branch");

-- Add tenant_id everywhere, fill it in, then make it required
ALTER TABLE "branch" ADD COLUMN "tenant_id" TEXT;
ALTER TABLE "user" ADD COLUMN "tenant_id" TEXT;
ALTER TABLE "conversation" ADD COLUMN "tenant_id" TEXT;
ALTER TABLE "message" ADD COLUMN "tenant_id" TEXT;
ALTER TABLE "activity" ADD COLUMN "tenant_id" TEXT;

UPDATE "branch" SET "tenant_id" = 'tenant-torquebay';
UPDATE "user" SET "tenant_id" = 'tenant-torquebay';
UPDATE "conversation" SET "tenant_id" = 'tenant-torquebay';
UPDATE "message" SET "tenant_id" = 'tenant-torquebay';
UPDATE "activity" SET "tenant_id" = 'tenant-torquebay';

ALTER TABLE "branch" ALTER COLUMN "tenant_id" SET NOT NULL;
ALTER TABLE "user" ALTER COLUMN "tenant_id" SET NOT NULL;
ALTER TABLE "conversation" ALTER COLUMN "tenant_id" SET NOT NULL;
ALTER TABLE "message" ALTER COLUMN "tenant_id" SET NOT NULL;
ALTER TABLE "activity" ALTER COLUMN "tenant_id" SET NOT NULL;

-- DropForeignKey
ALTER TABLE "user" DROP CONSTRAINT "user_branch_id_fkey";
ALTER TABLE "conversation" DROP CONSTRAINT "conversation_branch_id_fkey";
ALTER TABLE "conversation" DROP CONSTRAINT "conversation_owner_id_fkey";
ALTER TABLE "message" DROP CONSTRAINT "message_conversation_id_fkey";
ALTER TABLE "message" DROP CONSTRAINT "message_sender_id_fkey";
ALTER TABLE "activity" DROP CONSTRAINT "activity_conversation_id_fkey";
ALTER TABLE "activity" DROP CONSTRAINT "activity_user_id_fkey";

-- Names and handles are now unique within one tenant, not across all of them
DROP INDEX "branch_name_key";
DROP INDEX "user_username_key";
DROP INDEX "user_email_key";
DROP INDEX "conversation_channel_customer_handle_key";
DROP INDEX "conversation_branch_id_status_idx";
DROP INDEX "message_conversation_id_created_at_idx";
DROP INDEX "activity_conversation_id_created_at_idx";

CREATE UNIQUE INDEX "branch_tenant_id_id_key" ON "branch"("tenant_id", "id");
CREATE UNIQUE INDEX "branch_tenant_id_name_key" ON "branch"("tenant_id", "name");
CREATE UNIQUE INDEX "user_tenant_id_id_key" ON "user"("tenant_id", "id");
CREATE UNIQUE INDEX "user_tenant_id_username_key" ON "user"("tenant_id", "username");
CREATE UNIQUE INDEX "user_tenant_id_email_key" ON "user"("tenant_id", "email");
CREATE UNIQUE INDEX "conversation_tenant_id_id_key" ON "conversation"("tenant_id", "id");
CREATE UNIQUE INDEX "conversation_tenant_id_channel_customer_handle_key" ON "conversation"("tenant_id", "channel", "customer_handle");
CREATE INDEX "conversation_tenant_id_branch_id_status_idx" ON "conversation"("tenant_id", "branch_id", "status");
CREATE INDEX "message_tenant_id_conversation_id_created_at_idx" ON "message"("tenant_id", "conversation_id", "created_at");
CREATE INDEX "activity_tenant_id_conversation_id_created_at_idx" ON "activity"("tenant_id", "conversation_id", "created_at");

-- AddForeignKey: tenant_id is part of each link, so links can't cross tenants
ALTER TABLE "branch" ADD CONSTRAINT "branch_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "user" ADD CONSTRAINT "user_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "user" ADD CONSTRAINT "user_tenant_id_branch_id_fkey" FOREIGN KEY ("tenant_id", "branch_id") REFERENCES "branch"("tenant_id", "id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "conversation" ADD CONSTRAINT "conversation_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "conversation" ADD CONSTRAINT "conversation_tenant_id_branch_id_fkey" FOREIGN KEY ("tenant_id", "branch_id") REFERENCES "branch"("tenant_id", "id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "conversation" ADD CONSTRAINT "conversation_tenant_id_owner_id_fkey" FOREIGN KEY ("tenant_id", "owner_id") REFERENCES "user"("tenant_id", "id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "message" ADD CONSTRAINT "message_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "message" ADD CONSTRAINT "message_tenant_id_conversation_id_fkey" FOREIGN KEY ("tenant_id", "conversation_id") REFERENCES "conversation"("tenant_id", "id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "message" ADD CONSTRAINT "message_tenant_id_sender_id_fkey" FOREIGN KEY ("tenant_id", "sender_id") REFERENCES "user"("tenant_id", "id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "activity" ADD CONSTRAINT "activity_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "activity" ADD CONSTRAINT "activity_tenant_id_conversation_id_fkey" FOREIGN KEY ("tenant_id", "conversation_id") REFERENCES "conversation"("tenant_id", "id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "activity" ADD CONSTRAINT "activity_tenant_id_user_id_fkey" FOREIGN KEY ("tenant_id", "user_id") REFERENCES "user"("tenant_id", "id") ON DELETE RESTRICT ON UPDATE CASCADE;
