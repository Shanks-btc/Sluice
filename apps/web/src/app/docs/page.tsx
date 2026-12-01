import Link from "next/link";
import type { Metadata } from "next";
import { PageHead } from "../../components/page-head";
import { Icon } from "../../components/ui/icons";
import { DOC_SOURCES } from "../../lib/content-types";
import type { DocGroup, DocSource } from "../../lib/content-types";

export const metadata: Metadata = {
  title: "Docs",
  description: "How it works, the FAQ, the spec, the risks, the gas report, the design notes and the package documents, from the repository's own files.",
};

const ABOUT: Record<string, string> = {
  "how-it-works": "One paid call, from funding to withdrawal, step by step.",
  faq: "Short answers about payments, fees, limits and the kill switch.",
  "connect-a-client": "Add the payment proxy to your MCP client's configuration.",
  spec: "The Sluice payment scheme for MCP on QIE, with test vectors.",
  risks: "What can go wrong, who can do it, and what a user can still do about it.",
  gas: "Measured gas and cost on a local copy of QIE mainnet.",
  decisions: "The choices made while building, each with its reason.",
  "evidence-method": "How a transaction becomes a row, and what each claim shows.",
  "prior-work": "What was checked before building, and how Sluice differs.",
  sdk: "paidTool middleware, the EIP-712 intent and the facilitator client.",
  facilitator: "Verify, settle, status, onboard and relay, behind hard limits in code.",
  proxy: "The stdio payment proxy and the owner's budget.",
  "wallet-mcp": "Five read-only tools for an agent. It cannot sign.",
  "paid-tools": "Three example paid tools with real, read-only output.",
  terms: "What Sluice is, what you can count on, and what you are responsible for.",
  privacy: "What is collected, what stays in your browser, and what is public by nature.",
};

const GROUPS: DocGroup[] = ["Start", "Reference", "Packages", "Legal"];

/** The comparison with other work sits apart from the groups, under the note on the scheme. This index is the one page that leads to it. */
const PRIOR_WORK = "prior-work";

const card = (d: DocSource) => (
  <li key={d.slug} data-testid={d.slug === PRIOR_WORK ? PRIOR_WORK : undefined}>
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
);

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
            <ul className="doc-cards">{DOC_SOURCES.filter((d) => d.group === group && d.slug !== PRIOR_WORK).map(card)}</ul>
          </section>
        ))}
        <section className="stack gap-lg" aria-labelledby="about-title">
          <h2 id="about-title" className="h-section">About the scheme</h2>
          <p className="banner banner-info" data-testid="scheme-banner">Sluice uses its own sluice-intent payment scheme, in the style of HTTP 402.</p>
          <ul className="doc-cards">{DOC_SOURCES.filter((d) => d.slug === PRIOR_WORK).map(card)}</ul>
        </section>
      </div>
    </>
  );
}
