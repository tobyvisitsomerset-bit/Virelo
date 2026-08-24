ALTER TABLE "access_requests" DISABLE ROW LEVEL SECURITY;--> statement-breakpoint
DROP TABLE "access_requests" CASCADE;--> statement-breakpoint
ALTER TABLE "tenants" DROP COLUMN IF EXISTS "access_request_id";--> statement-breakpoint
DROP TYPE "public"."request_status";