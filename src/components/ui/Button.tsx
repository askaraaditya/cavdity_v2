import * as React from "react";
import { cn } from "@/lib/utils";

type ButtonVariant = "primary" | "secondary" | "ghost" | "glass";
type ButtonSize = "sm" | "md" | "lg";

interface BaseProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  className?: string;
}

type ButtonAsButton = BaseProps &
  React.ButtonHTMLAttributes<HTMLButtonElement> & { href?: undefined };

type ButtonAsLink = BaseProps &
  React.AnchorHTMLAttributes<HTMLAnchorElement> & { href: string };

type ButtonProps = ButtonAsButton | ButtonAsLink;

/**
 * Colour, border, shadow and press behaviour of each variant live in
 * globals.css (.ui-btn-*) and read the active component variant's tokens,
 * so the same <Button> is a glass pill, a flat outline or a brutalist block
 * depending on the Appearance the admin picked. Only layout lives here.
 */
const variantStyles: Record<ButtonVariant, string> = {
  primary: "ui-btn-primary",
  secondary: "ui-btn-secondary",
  ghost: "ui-btn-ghost",
  glass: "glass ui-btn-glass",
};

const sizeStyles: Record<ButtonSize, string> = {
  sm: "text-sm px-4 py-2 gap-1.5",
  md: "text-sm px-5 py-3 gap-2",
  lg: "text-base px-7 py-4 gap-2.5",
};

/**
 * Universal button/link component. Pass `href` to render an anchor,
 * otherwise it renders a native <button>. Every visual state (hover,
 * focus, active, disabled, loading) is handled here once.
 */
export function Button({ variant = "primary", size = "md", loading, className, ...props }: ButtonProps) {
  const shared = cn(
    "inline-flex items-center justify-center rounded-[var(--radius-full)] font-[weight:var(--btn-weight)]",
    "transition-[translate,scale,box-shadow,background-color,border-color,color] duration-[var(--duration-base)] ease-[var(--ease-out-expo)]",
    "active:scale-[0.97] disabled:opacity-50 disabled:pointer-events-none",
    // max-w-full: a long label wraps inside its container instead of pushing the page wider.
    "select-none whitespace-nowrap max-w-full",
    variantStyles[variant],
    sizeStyles[size],
    className
  );

  const content = (
    <>
      {loading && (
        <span
          className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"
          aria-hidden="true"
        />
      )}
      {/* inline-flex keeps icons (display:block under Tailwind preflight) on the same line as the label.
          The label stays on one line while it fits and wraps only when the container is narrower than it. */}
      <span className="inline-flex min-w-0 items-center gap-[inherit] whitespace-normal text-center [overflow-wrap:anywhere] [&>svg]:shrink-0">
        {props.children}
      </span>
    </>
  );

  if ("href" in props && props.href) {
    // children is destructured out so it isn't double-spread — `content` above already renders it.
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { href, children: _children, ...anchorProps } = props as ButtonAsLink;
    return (
      <a href={href} className={shared} aria-disabled={loading} {...anchorProps}>
        {content}
      </a>
    );
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { children: _children, ...buttonProps } = props as ButtonAsButton;
  return (
    <button className={shared} disabled={loading || (props as ButtonAsButton).disabled} {...buttonProps}>
      {content}
    </button>
  );
}
