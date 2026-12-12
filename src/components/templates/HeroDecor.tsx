/**
 * Small vector ornaments used by the playful templates. They are decoration
 * only (aria-hidden) and take their colour from `currentColor`, so a template
 * recolours them through its tokens.
 */
export function Flower({
  size = 28,
  className,
}: {
  size?: number;
  className?: string;
}) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
    >
      <path d="M12 2c0 0 2 4 0 6-2-2 0-6 0-6Zm0 20s-2-4 0-6c2 2 0 6 0 6ZM2 12s4-2 6 0c-2 2-6 0-6 0Zm20 0s-4 2-6 0c2-2 6 0 6 0ZM4.93 4.93s3.17 1.17 3.56 3.56c-2.39-.39-3.56-3.56-3.56-3.56Zm14.14 14.14s-3.17-1.17-3.56-3.56c2.39.39 3.56 3.56 3.56 3.56ZM4.93 19.07s1.17-3.17 3.56-3.56c-.39 2.39-3.56 3.56-3.56 3.56Zm14.14-14.14s-1.17 3.17-3.56 3.56c.39-2.39 3.56-3.56 3.56-3.56Z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

export function StarBurst({
  size = 22,
  className,
}: {
  size?: number;
  className?: string;
}) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
    >
      <path d="M12 0l1.5 10.5L24 12l-10.5 1.5L12 24l-1.5-10.5L0 12l10.5-1.5L12 0Z" />
    </svg>
  );
}
