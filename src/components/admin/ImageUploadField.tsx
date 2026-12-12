"use client";

import * as React from "react";
import { Upload, X, Loader2, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";

interface ImageUploadFieldProps {
  /** Form field name the resulting URL is submitted under. */
  name: string;
  label: string;
  defaultValue?: string | null;
  /** "circle" for avatars, "square" for logos, "wide" for 16:9 thumbnails, "portrait" for 4:5 profile photos. */
  previewShape?: "circle" | "square" | "wide" | "portrait";
  /** Selects the server-side upload preset (crop/aspect ratio, folder, size limit). Defaults to the original testimonial-photo behavior. */
  context?: "testimonial-photo" | "project-thumbnail" | "profile-photo";
  /**
   * Also offer a text input for pasting an https image link. Lets the
   * field work before Cloudinary is configured (or for an image that is
   * already hosted elsewhere). Off by default.
   */
  allowManualUrl?: boolean;
}

/**
 * Handles the full client-side upload flow: pick a file, upload it to
 * /api/upload, show a real loading state while it's in flight, show the
 * actual uploaded image as the preview (not a fake placeholder), and
 * surface the real error message if the upload fails (including the
 * "not configured" case when Cloudinary credentials aren't set).
 *
 * The resulting URL is submitted as a plain hidden input, so the parent
 * form's existing server action doesn't need any special handling beyond
 * reading `formData.get(name)` like any other field.
 */
export function ImageUploadField({
  name,
  label,
  defaultValue,
  previewShape = "circle",
  context = "testimonial-photo",
  allowManualUrl = false,
}: ImageUploadFieldProps) {
  const [url, setUrl] = React.useState(defaultValue ?? "");
  const [uploading, setUploading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [draft, setDraft] = React.useState("");
  const inputRef = React.useRef<HTMLInputElement>(null);
  const manualUrlId = React.useId();

  /** Accepts a pasted link only if it is https; anything else shows a clear error instead of failing silently on save. */
  function commitDraft() {
    const value = draft.trim();
    if (!value) return;
    if (!value.startsWith("https://")) {
      setError("Image links must start with https://");
      return;
    }
    setError(null);
    setUrl(value);
    setDraft("");
  }

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setError(null);

    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("context", context);
      const response = await fetch("/api/upload", { method: "POST", body: formData });
      const data = await response.json();

      if (!response.ok) {
        setError(data.error ?? "Upload failed. Please try again.");
        return;
      }

      setUrl(data.url);
      setDraft("");
    } catch {
      setError("Network error during upload. Please try again.");
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <div>
      <span className="mb-2 block text-sm font-medium text-[var(--color-text)]">{label}</span>
      <input type="hidden" name={name} value={url} />

      <div className={cn("flex gap-4", previewShape === "wide" ? "flex-col sm:flex-row sm:items-center" : "items-center")}>
        <div
          className={cn(
            "flex shrink-0 items-center justify-center overflow-hidden border border-[var(--color-border)] bg-[var(--color-bg-elevated)]",
            previewShape === "circle" && "h-16 w-16 rounded-full",
            previewShape === "square" && "h-16 w-16 rounded-[var(--radius-md)]",
            previewShape === "wide" && "aspect-video w-full max-w-xs rounded-[var(--radius-md)]",
            previewShape === "portrait" && "aspect-[4/5] w-28 rounded-[var(--radius-md)]"
          )}
        >
          {uploading ? (
            <Loader2 className="h-5 w-5 animate-spin text-[var(--color-text-subtle)]" aria-hidden="true" />
          ) : url ? (
            // eslint-disable-next-line @next/next/no-img-element -- remote Cloudinary URL, not a local static asset next/image can optimize without extra config
            <img src={url} alt="" className="h-full w-full object-cover" />
          ) : (
            <Upload className="h-5 w-5 text-[var(--color-text-subtle)]" aria-hidden="true" />
          )}
        </div>

        <div className="flex flex-col gap-1.5">
          <label
            className={cn(
              "inline-flex min-h-11 w-fit cursor-pointer items-center gap-1.5 rounded-[var(--radius-md)] border border-[var(--color-border)] px-3 py-2 text-sm font-medium text-[var(--color-text)] hover:bg-[var(--color-border)]",
              uploading && "pointer-events-none opacity-50"
            )}
          >
            <Upload className="h-4 w-4" aria-hidden="true" />
            {url ? "Replace image" : "Upload image"}
            <input
              ref={inputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              onChange={handleFileChange}
              disabled={uploading}
              className="sr-only"
            />
          </label>
          {url && !uploading && (
            <button
              type="button"
              onClick={() => {
                setUrl("");
                setDraft("");
              }}
              className="inline-flex min-h-11 w-fit items-center gap-1 px-1 text-xs font-medium text-[var(--color-text-subtle)] hover:text-danger sm:min-h-8"
            >
              <X className="h-3 w-3" aria-hidden="true" />
              Remove
            </button>
          )}
        </div>
      </div>

      {allowManualUrl && (
        <div className="mt-3">
          <label htmlFor={manualUrlId} className="mb-1.5 block text-xs font-medium text-[var(--color-text-subtle)]">
            Or paste an image link (https only)
          </label>
          <input
            id={manualUrlId}
            type="url"
            inputMode="url"
            autoComplete="off"
            placeholder="https://"
            value={draft}
            disabled={uploading}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={commitDraft}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                commitDraft();
              }
            }}
            className="min-h-11 w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg-elevated)] px-4 py-3 text-sm text-[var(--color-text)] focus:border-primary"
          />
        </div>
      )}

      {error && (
        <p role="alert" className="mt-2 flex items-center gap-1.5 text-sm text-danger">
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          {error}
        </p>
      )}
    </div>
  );
}
