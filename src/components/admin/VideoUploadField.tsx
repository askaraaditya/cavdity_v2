"use client";

import * as React from "react";
import { Upload, X, Loader2, AlertCircle, Video } from "lucide-react";
import { cn } from "@/lib/utils";

interface VideoUploadFieldProps {
  name: string;
  label: string;
  defaultValue?: string | null;
}

/**
 * Same upload/loading/error contract as ImageUploadField, for video.
 * The preview is a real <video> element (with real controls), inside a
 * fixed aspect-video container sized with object-contain so a video shot
 * in a different aspect ratio than 16:9 is letterboxed, never stretched.
 */
export function VideoUploadField({ name, label, defaultValue }: VideoUploadFieldProps) {
  const [url, setUrl] = React.useState(defaultValue ?? "");
  const [uploading, setUploading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const inputRef = React.useRef<HTMLInputElement>(null);

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setError(null);

    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("context", "project-video");
      const response = await fetch("/api/upload", { method: "POST", body: formData });
      const data = await response.json();

      if (!response.ok) {
        setError(data.error ?? "Upload failed. Please try again.");
        return;
      }

      setUrl(data.url);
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

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <div className="flex aspect-video w-full max-w-xs shrink-0 items-center justify-center overflow-hidden rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg-elevated)]">
          {uploading ? (
            <Loader2 className="h-5 w-5 animate-spin text-[var(--color-text-subtle)]" aria-hidden="true" />
          ) : url ? (
            <video src={url} controls playsInline preload="metadata" className="h-full w-full object-contain" />
          ) : (
            <Video className="h-6 w-6 text-[var(--color-text-subtle)]" aria-hidden="true" />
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
            {url ? "Replace video" : "Upload video"}
            <input
              ref={inputRef}
              type="file"
              accept="video/mp4,video/webm,video/quicktime"
              onChange={handleFileChange}
              disabled={uploading}
              className="sr-only"
            />
          </label>
          {url && !uploading && (
            <button
              type="button"
              onClick={() => setUrl("")}
              className="inline-flex min-h-11 w-fit items-center gap-1 px-1 text-xs font-medium text-[var(--color-text-subtle)] hover:text-danger sm:min-h-8"
            >
              <X className="h-3 w-3" aria-hidden="true" />
              Remove
            </button>
          )}
        </div>
      </div>

      {error && (
        <p role="alert" className="mt-2 flex items-center gap-1.5 text-sm text-danger">
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          {error}
        </p>
      )}
    </div>
  );
}
