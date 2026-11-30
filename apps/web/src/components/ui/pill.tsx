// A pill label, with three small accent squares when asked, and a link when it leads somewhere. And the small badge used for states.
import Link from "next/link";
import type { ReactNode } from "react";

export type Tone = "neutral" | "info" | "success" | "warn" | "error";

/** The classes of a state badge. `neutral` is the plain tag. */
export const tagClass = (tone: Tone): string => (tone === "neutral" ? "tag" : `tag tag-${tone}`);

export function Badge({ tone = "neutral", children, testid }: { tone?: Tone; children: ReactNode; testid?: string }) {
  return (
    <span className={tagClass(tone)} data-testid={testid}>
      {children}
    </span>
  );
}

export function Squares() {
  return (
    <span className="pill-squares" aria-hidden="true">
      <span />
      <span />
      <span />
    </span>
  );
}

export function Pill({ children, squares = false, href, testid }: { children: ReactNode; squares?: boolean; href?: string; testid?: string }) {
  const inner = (
    <>
      {squares ? <Squares /> : null}
      <span>{children}</span>
    </>
  );
  return href ? (
    <Link className="pill pill-link" href={href} data-testid={testid}>
      {inner}
    </Link>
  ) : (
    <span className="pill" data-testid={testid}>
      {inner}
    </span>
  );
}
