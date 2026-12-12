CREATE TYPE "public"."asset_kind" AS ENUM('SVG', 'PNG');--> statement-breakpoint
CREATE TYPE "public"."asset_status" AS ENUM('DRAFT', 'PUBLISHED');--> statement-breakpoint
CREATE TABLE "asset_versions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"asset_id" uuid NOT NULL,
	"version" integer NOT NULL,
	"markup" text,
	"data" "bytea",
	"width" integer NOT NULL,
	"height" integer NOT NULL,
	"byte_length" integer NOT NULL,
	"themeable" boolean DEFAULT false NOT NULL,
	"colors" text[] DEFAULT '{}' NOT NULL,
	"note" text DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "visual_assets" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"kind" "asset_kind" NOT NULL,
	"status" "asset_status" DEFAULT 'DRAFT' NOT NULL,
	"category" text DEFAULT 'icon' NOT NULL,
	"tags" text[] DEFAULT '{}' NOT NULL,
	"license" text DEFAULT '' NOT NULL,
	"source_note" text DEFAULT '' NOT NULL,
	"markup" text,
	"data" "bytea",
	"width" integer NOT NULL,
	"height" integer NOT NULL,
	"byte_length" integer NOT NULL,
	"themeable" boolean DEFAULT false NOT NULL,
	"colors" text[] DEFAULT '{}' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "visual_assets_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
ALTER TABLE "skill_categories" ADD COLUMN "icon" text;--> statement-breakpoint
ALTER TABLE "skills" ADD COLUMN "icon" text;--> statement-breakpoint
ALTER TABLE "asset_versions" ADD CONSTRAINT "asset_versions_asset_id_visual_assets_id_fk" FOREIGN KEY ("asset_id") REFERENCES "public"."visual_assets"("id") ON DELETE cascade ON UPDATE no action;