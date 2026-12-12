CREATE TABLE "site_settings" (
	"id" integer PRIMARY KEY DEFAULT 1 NOT NULL,
	"theme" text DEFAULT 'default' NOT NULL,
	"color_mode" text DEFAULT 'system' NOT NULL,
	"show_mode_toggle" boolean DEFAULT true NOT NULL,
	"accent" text DEFAULT 'blue' NOT NULL,
	"components" text DEFAULT 'glass' NOT NULL,
	"hero_layout" text DEFAULT 'split' NOT NULL,
	"projects_layout" text DEFAULT 'grid' NOT NULL,
	"skills_layout" text DEFAULT 'bars' NOT NULL,
	"nav_style" text DEFAULT 'bar' NOT NULL,
	"motion" text DEFAULT 'full' NOT NULL,
	"show_marquee" boolean DEFAULT true NOT NULL,
	"show_scroll_progress" boolean DEFAULT true NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
