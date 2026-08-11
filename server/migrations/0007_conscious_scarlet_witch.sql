CREATE TYPE "public"."audit_issue_severity" AS ENUM('critical', 'warning', 'minor');--> statement-breakpoint
CREATE TYPE "public"."audit_issue_status" AS ENUM('open', 'fixed', 'ignored');--> statement-breakpoint
CREATE TYPE "public"."audit_status" AS ENUM('running', 'completed', 'failed');--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "audit_broken_links" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"audit_id" uuid NOT NULL,
	"source_page_url" text NOT NULL,
	"broken_url" text NOT NULL,
	"status_code" integer,
	"link_type" text NOT NULL,
	"recommended_fix" text
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "audit_crawled_pages" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"audit_id" uuid NOT NULL,
	"page_url" text NOT NULL,
	"status_code" integer,
	"final_url" text,
	"title" text,
	"meta_description" text,
	"h1" text,
	"h2_count" integer DEFAULT 0 NOT NULL,
	"word_count" integer DEFAULT 0 NOT NULL,
	"image_count" integer DEFAULT 0 NOT NULL,
	"missing_alt_count" integer DEFAULT 0 NOT NULL,
	"internal_links_count" integer DEFAULT 0 NOT NULL,
	"external_links_count" integer DEFAULT 0 NOT NULL,
	"redirects_count" integer DEFAULT 0 NOT NULL,
	"has_https" boolean DEFAULT false NOT NULL,
	"has_canonical" boolean DEFAULT false NOT NULL,
	"has_viewport" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "audit_issues" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"audit_id" uuid NOT NULL,
	"issue_type" text NOT NULL,
	"category" text NOT NULL,
	"severity" "audit_issue_severity" NOT NULL,
	"page_url" text,
	"description" text NOT NULL,
	"why_it_matters" text,
	"recommended_fix" text,
	"priority" text,
	"difficulty" text,
	"impact" text,
	"status" "audit_issue_status" DEFAULT 'open' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "website_audits" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"contact_id" uuid,
	"website_url" text NOT NULL,
	"label" text,
	"status" "audit_status" DEFAULT 'running' NOT NULL,
	"overall_score" integer,
	"technical_score" integer,
	"metadata_score" integer,
	"content_score" integer,
	"accessibility_score" integer,
	"link_health_score" integer,
	"pages_crawled" integer DEFAULT 0 NOT NULL,
	"links_checked" integer DEFAULT 0 NOT NULL,
	"critical_issue_count" integer DEFAULT 0 NOT NULL,
	"warning_issue_count" integer DEFAULT 0 NOT NULL,
	"passed_check_count" integer DEFAULT 0 NOT NULL,
	"broken_link_count" integer DEFAULT 0 NOT NULL,
	"audited_by" uuid,
	"error_message" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"completed_at" timestamp with time zone
);
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "audit_broken_links" ADD CONSTRAINT "audit_broken_links_audit_id_website_audits_id_fk" FOREIGN KEY ("audit_id") REFERENCES "public"."website_audits"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "audit_crawled_pages" ADD CONSTRAINT "audit_crawled_pages_audit_id_website_audits_id_fk" FOREIGN KEY ("audit_id") REFERENCES "public"."website_audits"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "audit_issues" ADD CONSTRAINT "audit_issues_audit_id_website_audits_id_fk" FOREIGN KEY ("audit_id") REFERENCES "public"."website_audits"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "website_audits" ADD CONSTRAINT "website_audits_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "website_audits" ADD CONSTRAINT "website_audits_contact_id_crm_contacts_id_fk" FOREIGN KEY ("contact_id") REFERENCES "public"."crm_contacts"("id") ON DELETE set null ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "website_audits" ADD CONSTRAINT "website_audits_audited_by_users_id_fk" FOREIGN KEY ("audited_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_audit_broken_links_audit" ON "audit_broken_links" USING btree ("audit_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_audit_crawled_pages_audit" ON "audit_crawled_pages" USING btree ("audit_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_audit_issues_audit" ON "audit_issues" USING btree ("audit_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_website_audits_tenant_created" ON "website_audits" USING btree ("tenant_id","created_at");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_website_audits_tenant_contact" ON "website_audits" USING btree ("tenant_id","contact_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_website_audits_tenant_url" ON "website_audits" USING btree ("tenant_id","website_url");