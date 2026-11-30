import Link from "next/link";
import type { Metadata } from "next";
import { DiffersTable } from "../../components/doc-view";
import { PageHead } from "../../components/page-head";
import { Icon } from "../../components/ui/icons";
import { content } from "../../lib/content";
import { DOC_SOURCES } from "../../lib/content-types";
import type { DocGroup } from "../../lib/content-types";

export const metadata: Metadata = {
  title: "Docs",
  description: "The spec, the risks, the gas report, the decisions and the package documents, rendered from the repository's own files.",
};

const ABOUT: Record<string, string> = {
  faq: "Short answers about payments, fees, risks and what has been used.",
  "connect-a-client": "Claude Code and Cursor setup. Documented, not yet tested with real clients.",
  spec: "The Sluice payment scheme for MCP on QIE, with test vectors.",
  risks: "What can go wrong, who can do it, and what a user can still do about it.",
  gas: "Measured gas and cost on a local copy of QIE mainnet.",
  decisions: "The choices made while building, each with its reason.",
  sdk: "paidTool middleware, the EIP-712 intent and the facilitator client.",
  facilitator: "Verify, settle, status, onboard and relay, behind hard limits in code.",
  proxy: "The stdio payment proxy and the owner's budget.",
  "wallet-mcp": "Five read-only tools for an agent. It cannot sign.",
  "paid-tools": "Three example paid tools with real, read-only output.",
  terms: "What Sluice is, what you can count on, and what you are responsible for.",
  privacy: "What is collected, what stays in your browser, and what is public by nature.",
};

const GROUPS: DocGroup[] = ["Start", "Reference", "Packages", "Legal"];

export default function DocsIndex() {
  return (
    <>
      <PageHead eyebrow="Docs" title="Documents">
        <p>
          Rendered from the repository&apos;s own files. The evidence file has its own page: <Link className="link" href="/evidence">Evidence</Link>.
        </p>
      </PageHead>
      <div className="wrap stack gap-xl page-body">
        {GROUPS.map((group) => (
          <section key={group} className="stack gap-lg" aria-labelledby={`g-${group}`}>
            <h2 id={`g-${group}`} className="h-section">{group}</h2>
            <ul className="doc-cards">
              {DOC_SOURCES.filter((d) => d.group === group).map((d) => (
                <li key={d.slug}>
                  <Link className="card card-solid doc-card" href={`/docs/${d.slug}`}>
                    <span className="doc-card-top">
                      <Icon name="document" size={22} />
                      <Icon name="arrow" size={20} />
                    </span>
                    <h3>{d.title}</h3>
                    <p className="muted">{ABOUT[d.slug]}</p>
                    <span className="mono muted doc-card-source">{d.source}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
        <section id="differs" className="stack gap-lg" aria-labelledby="differs-title">
          <h2 id="differs-title" className="h-section">How this differs</h2>
          <p className="banner banner-info">Sluice&apos;s scheme is an independent scheme. It is not an official x402 scheme, and nobody at x402 reviewed it.</p>
          <DiffersTable intro={content.differs.intro} rows={content.differs.rows} />
        </section>
      </div>
    </>
  );
}
