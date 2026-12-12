import { NextResponse } from "next/server";
import { v2 as cloudinary } from "cloudinary";
import { auth } from "@/auth";
import { getCloudinaryConfig } from "@/lib/env";
import { matchesDeclaredType, SIGNATURE_BYTES } from "@/lib/upload-signature";

/**
 * Admin-only media upload endpoint. Used for testimonial author photos
 * and project thumbnails/videos. Requires a signed-in session (any
 * role — this isn't a destructive action, so it doesn't need
 * requireSuperAdmin).
 *
 * The `context` field in the form data selects the upload preset
 * (folder, aspect ratio/crop, resource type, size limit). Backward
 * compatible: omitting `context` behaves exactly like the original
 * testimonial-photo-only version of this endpoint did.
 *
 * The file's first bytes must also match its declared type (see
 * src/lib/upload-signature.ts), so a script or page renamed to .png is
 * refused before it is forwarded to the media host.
 *
 * Requires either CLOUDINARY_URL or the three CLOUDINARY_CLOUD_NAME,
 * CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET to be set (read on every
 * request by src/lib/env.ts). Without them, this endpoint returns a
 * clear 503 error explaining exactly what's missing — it does not
 * silently pretend to succeed. See .env.example and README.md.
 */

const IMAGE_MIME_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];
const VIDEO_MIME_TYPES = ["video/mp4", "video/webm", "video/quicktime"];

type UploadContext = "testimonial-photo" | "project-thumbnail" | "project-video" | "profile-photo";

interface ContextConfig {
  resourceType: "image" | "video";
  allowedMimeTypes: string[];
  maxFileSizeBytes: number;
  folder: string;
  // Cloudinary transformation array, shaped per context so every image
  // upload path keeps a real, correct aspect ratio (no stretching) —
  // "fill" crops to the target ratio instead of squashing.
  transformation: Record<string, unknown>[];
}

const CONTEXT_CONFIG: Record<UploadContext, ContextConfig> = {
  "testimonial-photo": {
    resourceType: "image",
    allowedMimeTypes: IMAGE_MIME_TYPES,
    maxFileSizeBytes: 5 * 1024 * 1024, // 5MB
    folder: "cavdity-portfolio/testimonials",
    // Square avatar crop, face-aware.
    transformation: [{ width: 400, height: 400, crop: "fill", gravity: "face" }, { quality: "auto", fetch_format: "auto" }],
  },
  "project-thumbnail": {
    resourceType: "image",
    allowedMimeTypes: IMAGE_MIME_TYPES,
    maxFileSizeBytes: 8 * 1024 * 1024, // 8MB — project screenshots can be larger
    folder: "cavdity-portfolio/projects",
    // 16:9 landscape crop — matches the aspect-video container the
    // thumbnail renders in everywhere in the UI, so nothing gets
    // stretched or squashed to fit.
    transformation: [{ width: 1280, height: 720, crop: "fill", gravity: "auto" }, { quality: "auto", fetch_format: "auto" }],
  },
  "profile-photo": {
    resourceType: "image",
    allowedMimeTypes: IMAGE_MIME_TYPES,
    maxFileSizeBytes: 6 * 1024 * 1024, // 6MB
    folder: "cavdity-portfolio/profile",
    // 4:5 portrait crop, face-aware: matches the aspect-[4/5] frame the
    // photo renders in on the homepage hero, so it is never stretched.
    transformation: [{ width: 960, height: 1200, crop: "fill", gravity: "face" }, { quality: "auto", fetch_format: "auto" }],
  },
  "project-video": {
    resourceType: "video",
    allowedMimeTypes: VIDEO_MIME_TYPES,
    maxFileSizeBytes: 50 * 1024 * 1024, // 50MB
    folder: "cavdity-portfolio/projects",
    // No crop for video — resized to a max width, aspect ratio preserved,
    // format/quality auto-optimized for web delivery.
    transformation: [{ width: 1280, crop: "limit" }, { quality: "auto", fetch_format: "auto" }],
  },
};

function resolveContext(raw: FormDataEntryValue | null): ContextConfig {
  // Own-property check on purpose: `in` also matches inherited keys such as
  // "constructor" or "__proto__", which resolved to a non-config object and
  // crashed the route with a 500 instead of falling back to the default.
  if (typeof raw === "string" && Object.hasOwn(CONTEXT_CONFIG, raw)) {
    return CONTEXT_CONFIG[raw as UploadContext];
  }
  // Default preserves the original endpoint's behavior exactly, for any
  // caller that doesn't send a context (backward compatible).
  return CONTEXT_CONFIG["testimonial-photo"];
}

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "No file provided." }, { status: 400 });
  }

  const config = resolveContext(formData.get("context"));

  if (!config.allowedMimeTypes.includes(file.type)) {
    const kind = config.resourceType === "video" ? "video" : "image";
    return NextResponse.json(
      { error: `Unsupported file type "${file.type}" for ${kind} upload. Allowed: ${config.allowedMimeTypes.join(", ")}.` },
      { status: 422 }
    );
  }

  if (file.size > config.maxFileSizeBytes) {
    const maxMb = config.maxFileSizeBytes / 1024 / 1024;
    return NextResponse.json(
      { error: `File is too large (${(file.size / 1024 / 1024).toFixed(1)}MB). Max size is ${maxMb}MB.` },
      { status: 422 }
    );
  }

  let buffer: Buffer;
  try {
    buffer = Buffer.from(await file.arrayBuffer());
  } catch {
    return NextResponse.json({ error: "The file could not be read." }, { status: 400 });
  }

  if (!matchesDeclaredType(file.type, buffer.subarray(0, SIGNATURE_BYTES))) {
    return NextResponse.json({ error: "The file's contents do not match its type." }, { status: 422 });
  }

  const credentials = getCloudinaryConfig();

  if (!credentials) {
    return NextResponse.json(
      {
        error:
          "Media upload is not configured. Set CLOUDINARY_URL (or CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET) in your environment (see .env.example).",
      },
      { status: 503 }
    );
  }

  cloudinary.config({
    cloud_name: credentials.cloudName,
    api_key: credentials.apiKey,
    api_secret: credentials.apiSecret,
    secure: true,
  });

  try {
    const result = await new Promise<{ secure_url: string }>((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          folder: config.folder,
          resource_type: config.resourceType,
          transformation: config.transformation,
        },
        (error, uploadResult) => {
          if (error || !uploadResult) {
            reject(error ?? new Error("Upload failed with no error detail."));
          } else {
            resolve(uploadResult as { secure_url: string });
          }
        }
      );
      uploadStream.end(buffer);
    });

    return NextResponse.json({ url: result.secure_url });
  } catch (error) {
    console.error("[upload] Cloudinary upload failed:", error);
    return NextResponse.json({ error: "Upload failed. Please try again." }, { status: 502 });
  }
}
