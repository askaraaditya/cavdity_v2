import { initialsOf } from "@/components/templates/hero-data";
import { cn } from "@/lib/utils";

interface RoundAvatarProps {
  name: string;
  avatarUrl: string | null;
  alt: string;
  className?: string;
}

/**
 * A small circular portrait for cards. The photo is the one set on the
 * Profile page; without one it shows the owner's initials. The size comes from
 * the className the caller passes (a width and height), so the same piece fits
 * a profile card and a corner chip.
 */
export function RoundAvatar({ name, avatarUrl, alt, className }: RoundAvatarProps) {
  if (avatarUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- remote Cloudinary/https URL managed from the CMS
      <img src={avatarUrl} alt={alt} loading="eager" decoding="async" className={cn("shrink-0 rounded-full object-cover object-top", className)} />
    );
  }
  return (
    <span
      role="img"
      aria-label={alt}
      className={cn("flex shrink-0 items-center justify-center rounded-full bg-[var(--color-muted)] font-display text-[var(--color-link)]", className)}
    >
      {initialsOf(name)}
    </span>
  );
}
