CREATE TABLE "profile" (
	"id" integer PRIMARY KEY DEFAULT 1 NOT NULL,
	"display_name" text,
	"role" text,
	"tagline" text,
	"avatar_url" text,
	"avatar_alt" text,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
