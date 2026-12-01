"use client";
// The navigation and the theme toggle: a bar that stays at the top with the pages in the middle. On a narrow screen the links move into a
// sheet that opens from a native disclosure, which works without scripts and is reachable by keyboard; it closes when a page is chosen.
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { applyChoice, readChoice, resolveTheme, storeChoice, toggled } from "../lib/theme";
import type { Resolved } from "../lib/theme";
import { Wordmark } from "./brand";
import { ButtonLink } from "./ui/button";
import { Icon } from "./ui/icons";

/** The five primary pages. The wallet and status pages are reached from the demo, the evidence page and the footer. */
export const NAV_LINKS = [
  { href: "/", label: "Product" },
  { href: "/demo", label: "Demo" },
  { href: "/builder", label: "Builders" },
  { href: "/docs", label: "Docs" },
  { href: "/evidence", label: "Evidence" },
] as const;

export function ThemeToggle() {
  const [showing, setShowing] = useState<Resolved>("light");

  useEffect(() => {
    const dark = window.matchMedia("(prefers-color-scheme: dark)");
    const sync = () => setShowing(resolveTheme(readChoice(window.localStorage), dark.matches));
    sync();
    dark.addEventListener("change", sync);
    return () => dark.removeEventListener("change", sync);
  }, []);

  const flip = () => {
    const next = toggled(showing);
    applyChoice(document.documentElement, next);
    storeChoice(window.localStorage, next);
    setShowing(next);
  };

  return (
    <button type="button" className="icon-btn" onClick={flip} aria-label={showing === "dark" ? "Switch to the light theme" : "Switch to the dark theme"} data-testid="theme-toggle" data-theme-showing={showing}>
      <Icon name={showing === "dark" ? "sun" : "moon"} />
    </button>
  );
}

/** `status` is the header's status light, rendered on the server and passed in. */
export function Nav({ status }: { status?: ReactNode }) {
  const pathname = usePathname();
  const menu = useRef<HTMLDetailsElement>(null);
  const current = (href: string) => (pathname === href || (href !== "/" && pathname.startsWith(`${href}/`)) ? ("page" as const) : undefined);

  useEffect(() => {
    if (menu.current) menu.current.open = false;
  }, [pathname]);

  // Escape closes the sheet and puts the focus back on the button that opened it.
  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      const sheet = menu.current;
      if (e.key !== "Escape" || !sheet?.open) return;
      sheet.open = false;
      sheet.querySelector("summary")?.focus();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  return (
    <header className="navwrap">
      <nav className="nav wrap" aria-label="Main">
        <Link href="/" className="brand" aria-label="Sluice, home">
          <Wordmark />
        </Link>
        <ul className="nav-links">
          {NAV_LINKS.map((l) => (
            <li key={l.href}>
              <Link href={l.href} aria-current={current(l.href)}>
                {l.label}
              </Link>
            </li>
          ))}
        </ul>
        <div className="nav-actions">
          {status}
          <ThemeToggle />
          <ButtonLink href="/demo" className="nav-launch">
            Launch app
          </ButtonLink>
          <details className="nav-menu" ref={menu}>
            <summary aria-label="Menu">
              <Icon name="menu" size={22} className="when-closed" />
              <Icon name="close" size={22} className="when-open" />
            </summary>
            <div className="nav-sheet">
              <ul>
                {NAV_LINKS.map((l) => (
                  <li key={l.href}>
                    <Link href={l.href} aria-current={current(l.href)}>
                      {l.label}
                      <Icon name="chevron" size={18} />
                    </Link>
                  </li>
                ))}
              </ul>
              <ButtonLink href="/demo" className="sheet-launch">
                Launch app
              </ButtonLink>
            </div>
          </details>
        </div>
      </nav>
    </header>
  );
}
