ALTER TABLE "integrations" ADD COLUMN "access_token_encrypted" text;--> statement-breakpoint
ALTER TABLE "integrations" ADD COLUMN "refresh_token_encrypted" text;--> statement-breakpoint
ALTER TABLE "integrations" ADD COLUMN "token_expires_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "integrations" ADD COLUMN "scopes" text;--> statement-breakpoint
ALTER TABLE "integrations" ADD COLUMN "provider_account_label" text;