CREATE TYPE "public"."section_item_status" AS ENUM('DRAFT', 'PUBLISHED');--> statement-breakpoint
CREATE TYPE "public"."section_kind" AS ENUM('SERVICE', 'PRICING', 'PROCESS', 'FAQ');--> statement-breakpoint
CREATE TABLE "section_items" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"kind" "section_kind" NOT NULL,
	"title" text NOT NULL,
	"body" text DEFAULT '' NOT NULL,
	"meta" text,
	"points" text[] DEFAULT '{}' NOT NULL,
	"icon" text,
	"cta_label" text,
	"cta_url" text,
	"highlighted" boolean DEFAULT false NOT NULL,
	"status" "section_item_status" DEFAULT 'DRAFT' NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "site_settings" ADD COLUMN "section_config" jsonb DEFAULT '{}'::jsonb NOT NULL;