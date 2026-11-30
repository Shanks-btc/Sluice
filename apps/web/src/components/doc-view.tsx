// A repository document, rendered. The sidebar lists every document, and on a narrow screen the same list sits in a drawer; the document's
// own headings are listed above it as anchors, and links to the document before and after it follow it. The Markdown is rendered by
// src/lib/markdown.ts, which escapes everything, so the HTML below is the renderer's own output.
import Link from "next/link";
import { DOC_SOURCES } from "../lib/content-types";
import type { DiffersRow, DocGroup } from "../lib/content-types";
import { renderInline } from "../lib/markdown";
import type { Heading } from "../lib/markdown";
import { Icon } from "./ui/icons";

const GROUPS: DocGroup[] = ["Start", "Reference", "Packages", "Legal"];

function DocList({ current }: { current?: string }) {
  return (
    <>
      {GROUPS.map((group) => (
        <div key={group} className="docs-group">
          <p className="docs-group-title">{group}</p>
          <ul>
            {DOC_SOURCES.filter((d) => d.group === group).map((d) => (
              <li key={d.slug}>
                <Link href={`/docs/${d.slug}`} aria-current={current === d.slug ? "page" : undefined}>
                  {d.title}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
      <div className="docs-group">
        <p className="docs-group-title">Also</p>
        <ul>
          <li>
            <Link href="/evidence">Evidence</Link>
          </li>
        </ul>
      </div>
    </>
  );
}

export function DocsSidebar({ current }: { current?: string }) {
  return (
    <nav className="docs-nav" aria-label="Documents">
      <DocList current={current} />
    </nav>
  );
}

/** The sidebar's list, for a narrow screen: closed until asked for, and closed again by the page it leads to. */
export function DocsDrawer({ current }: { current?: string }) {
  const title = DOC_SOURCES.find((d) => d.slug === current)?.title;
  return (
    <details key={current} className="docs-drawer">
      <summary>
        <Icon name="menu" size={18} />
        <span>Documents{title ? `: ${title}` : ""}</span>
      </summary>
      <nav aria-label="All documents">
        <DocList current={current} />
      </nav>
    </details>
  );
}

export function Toc({ headings }: { headings: Heading[] }) {
  const items = headings.filter((h) => h.depth === 2 || h.depth === 3);
  if (items.length === 0) return null;
  return (
    <details className="docs-toc" open={items.length <= 12}>
      <summary>{items.length === 1 ? "On this page (1 section)" : `On this page (${items.length} sections)`}</summary>
      <ul>
        {items.map((h) => (
          <li key={h.id} className={h.depth === 3 ? "toc-sub" : undefined}>
            <a href={`#${h.id}`}>{h.text}</a>
          </li>
        ))}
      </ul>
    </details>
  );
}

/** The documents before and after this one, in the sidebar's order. */
export function DocsPager({ current }: { current: string }) {
  const at = DOC_SOURCES.findIndex((d) => d.slug === current);
  const before = at > 0 ? DOC_SOURCES[at - 1] : undefined;
  const after = at >= 0 ? DOC_SOURCES[at + 1] : undefined;
  if (!before && !after) return null;
  return (
    <nav className="docs-pager" aria-label="Previous and next document">
      {before ? (
        <Link href={`/docs/${before.slug}`} className="pager-link pager-prev">
          <span className="muted">Previous</span>
          <span>
            <Icon name="back" size={18} />
            {before.title}
          </span>
        </Link>
      ) : (
        <span />
      )}
      {after ? (
        <Link href={`/docs/${after.slug}`} className="pager-link pager-next">
          <span className="muted">Next</span>
          <span>
            {after.title}
            <Icon name="chevron" size={18} />
          </span>
        </Link>
      ) : null}
    </nav>
  );
}

/** The README's comparison with other work, as the README has it. */
export function DiffersTable({ intro, rows }: { intro: string; rows: readonly DiffersRow[] }) {
  const options = { source: "README.md" } as const;
  return (
    <>
      <p className="muted" data-testid="differs-intro">
        {intro.replace(/\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/`/g, "")}
      </p>
      {/* The table scrolls inside its own box on a mid-sized screen, so it can be reached from the keyboard. */}
      {/* eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex */}
      <div className="table-wrap" role="region" aria-label="How this differs from other work" tabIndex={0}>
        <table className="table differs-table" data-testid="differs-table">
          <thead>
            <tr>
              <th>Other work</th>
              <th>What the pre-build check shows</th>
              <th>How Sluice differs</th>
              <th>Unknown</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.other}>
                <td data-label="Other work" dangerouslySetInnerHTML={{ __html: renderInline(r.other, options) }} />
                <td data-label="What the check shows" dangerouslySetInnerHTML={{ __html: renderInline(r.shows, options) }} />
                <td data-label="How Sluice differs" dangerouslySetInnerHTML={{ __html: renderInline(r.differs, options) }} />
                <td data-label="Unknown" dangerouslySetInnerHTML={{ __html: renderInline(r.unknown, options) }} />
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

export function Prose({ html, source }: { html: string; source: string }) {
  return <article className="prose" data-source={source} dangerouslySetInnerHTML={{ __html: html }} />;
}
