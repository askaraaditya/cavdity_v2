import { NextResponse } from "next/server";
import { z } from "zod";
import { createRateLimiter } from "@/lib/rate-limit";

/**
 * Contact form submission endpoint.
 *
 * Behavior:
 * - Validates and sanitizes the payload with zod.
 * - Rate-limits per IP using a shared, bounded in-memory sliding window
 *   (see src/lib/rate-limit.ts). Fine for a single-instance deploy; swap
 *   for a shared store like Upstash Redis if this is deployed across
 *   multiple serverless regions/instances.
 * - If RESEND_API_KEY is set in the environment, sends a real email via
 *   the Resend API. If it is not set, the submission is logged on the
 *   server and a success response is still returned, so the UI can be
 *   built and tested before email delivery is wired up. Set
 *   RESEND_API_KEY and CONTACT_TO_EMAIL in your environment to go live.
 */

// Every limit carries its own message. The text of a failed check is sent back to the visitor, so it must not depend on
// the validation library's default wording (that wording changed between releases and, for the honeypot, would say what to leave empty).
const contactSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(100, "Name must be at most 100 characters"),
  email: z.string().trim().email("Enter a valid email address").max(200, "Enter a valid email address"),
  message: z.string().trim().min(10, "Message must be at least 10 characters").max(4000, "Message must be at most 4000 characters"),
  // Honeypot field — real users never fill this in; bots often do.
  company: z.string().max(0, "Invalid submission.").optional().or(z.literal("")),
});

const contactRateLimiter = createRateLimiter({ windowMs: 60_000, max: 5 });

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export async function POST(request: Request) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";

  if (contactRateLimiter.check(ip)) {
    return NextResponse.json(
      { error: "Too many submissions. Please try again in a minute." },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const parsed = contactSchema.safeParse(body);
  if (!parsed.success) {
    const firstError = parsed.error.issues[0]?.message ?? "Invalid submission.";
    return NextResponse.json({ error: firstError }, { status: 422 });
  }

  // Honeypot tripped — silently accept without sending, to not tip off bots.
  if (parsed.data.company) {
    return NextResponse.json({ success: true });
  }

  const { name, email, message } = parsed.data;
  const resendApiKey = process.env.RESEND_API_KEY;
  const toEmail = process.env.CONTACT_TO_EMAIL;

  if (!resendApiKey || !toEmail) {
    console.info("[contact] Email not configured — logging submission instead:", {
      name,
      email,
      message,
    });
    return NextResponse.json({ success: true });
  }

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${resendApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: "Portfolio Contact <onboarding@resend.dev>",
        to: [toEmail],
        reply_to: email,
        subject: `New portfolio message from ${name}`,
        html: `<p><strong>Name:</strong> ${escapeHtml(name)}</p><p><strong>Email:</strong> ${escapeHtml(
          email
        )}</p><p><strong>Message:</strong></p><p>${escapeHtml(message).replace(/\n/g, "<br />")}</p>`,
      }),
    });

    if (!response.ok) {
      const errorBody = await response.text();
      console.error("[contact] Resend API error:", errorBody);
      return NextResponse.json({ error: "Message could not be sent. Please try again shortly." }, { status: 502 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[contact] Unexpected error sending email:", error);
    return NextResponse.json({ error: "Message could not be sent. Please try again shortly." }, { status: 500 });
  }
}
