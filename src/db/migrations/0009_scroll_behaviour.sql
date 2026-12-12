ALTER TABLE "site_settings" ADD COLUMN "scroll_effect" text DEFAULT 'auto' NOT NULL;--> statement-breakpoint
ALTER TABLE "site_settings" ADD COLUMN "scroll_indicator" text DEFAULT 'auto' NOT NULL;--> statement-breakpoint
ALTER TABLE "site_settings" ADD COLUMN "scroll_depth" boolean DEFAULT true NOT NULL;