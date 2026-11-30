// Buttons and links that look like buttons.
//
//   arrow  the page's main way forward: a dark circle with an arrow, then the label
//   dark   a form's own action (review, confirm, send): a solid dark pill
//   soft   the second choice beside either: a pale pill
//   ghost  a quiet third choice
import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { Icon } from "./icons";

export type ButtonVariant = "arrow" | "dark" | "soft" | "ghost";

export const buttonClass = (variant: ButtonVariant, size?: "sm", extra?: string): string => ["btn", `btn-${variant}`, size === "sm" ? "btn-sm" : "", extra ?? ""].filter(Boolean).join(" ");

/** The dark circle of the arrow button. */
export function ArrowOrb() {
  return (
    <span className="btn-orb" aria-hidden="true">
      <Icon name="chevron" size={18} />
    </span>
  );
}

export function ButtonLink({ href, variant = "arrow", size, className, children }: { href: string; variant?: ButtonVariant; size?: "sm"; className?: string; children: ReactNode }) {
  return (
    <Link className={buttonClass(variant, size, className)} href={href}>
      {variant === "arrow" ? <ArrowOrb /> : null}
      {children}
    </Link>
  );
}

export function Button({ variant = "dark", size, className, children, type = "button", ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant; size?: "sm" }) {
  return (
    <button type={type} className={buttonClass(variant, size, className)} {...rest}>
      {variant === "arrow" ? <ArrowOrb /> : null}
      {children}
    </button>
  );
}
