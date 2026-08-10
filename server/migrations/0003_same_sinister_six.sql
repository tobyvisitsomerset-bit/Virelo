CREATE TYPE "public"."sync_status" AS ENUM('success', 'error');--> statement-breakpoint
ALTER TABLE "integrations" ADD COLUMN "last_sync_status" "sync_status";--> statement-breakpoint
ALTER TABLE "integrations" ADD COLUMN "last_sync_error" text;