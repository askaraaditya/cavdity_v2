ALTER TABLE "site_settings" ADD COLUMN "template" text DEFAULT 'classic' NOT NULL;--> statement-breakpoint
ALTER TABLE "site_settings" ADD COLUMN "testimonials_layout" text DEFAULT 'grid' NOT NULL;--> statement-breakpoint
ALTER TABLE "site_settings" ADD COLUMN "show_stats" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "site_settings" ADD COLUMN "show_cta" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "site_settings" ADD COLUMN "show_gallery" boolean DEFAULT false NOT NULL;