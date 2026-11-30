import Link from "next/link";
import type { Metadata } from "next";
import { Suspense } from "react";
import { FlowSteps } from "../components/home/flow-steps";
import { ControlsPreview, EvidencePreview, HealthPreview, PaymentRequiredPreview, PreviewPending, SignedIntentPreview, SnippetPreview, ToolsPreview } from "../components/home/previews";
import { ChainCounts, ChainCountsPending, RecordedCounts } from "../components/home/proof";
import { ProofStrip } from "../components/proof-strip";
import { StatusGrid } from "../components/status-badge";
import { TrustStrip } from "../components/trust-strip";
import { ButtonLink } from "../components/ui/button";
import { Panel } from "../components/ui/panel";
import { Pill } from "../components/ui/pill";
import { Tabs } from "../components/ui/tabs";
import { HOW_STEPS, IDEA_SENTENCES, PROBLEMS, QUSDC_FINDING, SAFETY, liveLimits } from "../content/copy";
import { loadConfigFromProcess } from "../lib/config";
import { content, fork } from "../lib/content";
import { evidenceStats, heroLabel } from "../lib/evidence-stats";
import { ownRowsPhrase } from "../lib/own-rows";
import { renderInline } from "../lib/markdown";
import { MAINNET } from "../lib/networks";

export const metadata: Metadata = { alternates: { canonical: "/" } };

const mdOptions = { source: "README.md" } as const;

/** What each of the safety cards is about, in the cards' order. */
const SAFETY_ABOUT = ["Contracts", "Fees", "Owner", "Agent keys", "Allowance", "Exit"] as const;

export default function Landing() {
  const rows = content.evidence.rows;
  const { mainnet, testnet, own } = content.evidence;
  const label = heroLabel(evidenceStats(rows, content.ownAddresses), MAINNET.chainId);
  return (
    <div className="landing">
      <section className="hero">
        <div className="shapes" aria-hidden="true">
          <span className="shape shape-a" />
          <span className="shape shape-b" />
          <span className="shape shape-c" />
        </div>
        <div className="wrap hero-inner">
          <Pill href="/evidence" squares testid="hero-pill">
            {label}
          </Pill>
          <h1 className="display">
            <span>Builders get paid.</span> <span>Agents pay per request.</span>
          </h1>
          <p className="hero-sub" data-testid="idea">
            <span>{IDEA_SENTENCES[0]}</span> <span>{IDEA_SENTENCES[1]}</span>
          </p>
          <div className="hero-cta">
            <ButtonLink href="/demo">Try a paid call</ButtonLink>
            <ButtonLink href="/docs" variant="soft">
              Read the docs
            </ButtonLink>
          </div>
          <p className="hero-status" data-testid="hero-status">
            Verified mainnet rows in the evidence file: {mainnet}{ownRowsPhrase(mainnet, own.mainnet)}. Testnet: {testnet}{ownRowsPhrase(testnet, own.testnet)}.{" "}
            {mainnet === 0 ? "Nothing is deployed to a QIE network yet. What is built has been tested on a local copy of QIE mainnet." : ""}
          </p>
        </div>
      </section>

      <section className="showcase" aria-labelledby="showcase-title">
        <div className="wrap">
          <h2 id="showcase-title" className="sr-only">
            The product, one part at a time
          </h2>
          <Tabs
            label="Parts of the product"
            testPrefix="home-"
            testid="home-tabs"
            className="showcase-tabs"
            items={[
              { id: "wallet", label: "Agent wallet", icon: "wallet", panel: <div className="stage"><SignedIntentPreview /></div> },
              { id: "builder", label: "Builder dashboard", icon: "coins", panel: <div className="stage"><Suspense fallback={<PreviewPending title="Builder dashboard: priced tools" />}><ToolsPreview /></Suspense></div> },
              { id: "evidence", label: "Evidence", icon: "document", panel: <div className="stage"><EvidencePreview /></div> },
              { id: "status", label: "Status", icon: "gauge", panel: <div className="stage"><Suspense fallback={<PreviewPending title="Status: the services" />}><HealthPreview /></Suspense></div> },
            ]}
          />
        </div>
      </section>

      <TrustStrip />

      <section className="section" id="features" aria-labelledby="features-title">
        <div className="wrap stack gap-lg">
          <header className="section-head">
            <h2 id="features-title">Everything one paid call needs</h2>
            <p className="lede">A price on the tool, a signed payment from the agent, settlement on QIE, and limits the owner sets.</p>
          </header>
          <Panel
            id="pay"
            title="Pay per request"
            text={HOW_STEPS[1].body}
            features={[{ icon: "bolt", label: "HTTP 402-style" }, { icon: "coins", label: "Paid in QUSDC" }, { icon: "key", label: "No API key" }]}
            link={{ href: "/demo", label: "Try a paid call" }}
          >
            <PaymentRequiredPreview />
          </Panel>
          <Panel
            id="builders"
            flip
            title="Get paid as a builder"
            text={HOW_STEPS[0].body}
            features={[{ icon: "code", label: "SDK paywall" }, { icon: "sliders", label: "Your price" }, { icon: "wallet", label: "Withdraw earnings" }]}
            link={{ href: "/builder", label: "Wrap a tool" }}
          >
            <SnippetPreview />
          </Panel>
          <Panel
            id="verify"
            title="Verify every payment"
            text="A row is added to the evidence file only after a transaction has been read back from the chain. One command reads every row again."
            features={[{ icon: "document", label: "Recorded rows" }, { icon: "checkCircle", label: "Re-check command" }, { icon: "external", label: "Explorer links" }]}
            link={{ href: "/evidence", label: "See how it counts" }}
          >
            <EvidencePreview title="Evidence file: newest rows" limit={4} />
          </Panel>
          <Panel
            id="control"
            flip
            title="Stay in control"
            text="An agent key spends only inside its budget, cap per call, expiry and tool list. The facilitator has a kill switch, and hard caps on the gas it spends and sends."
            features={[{ icon: "sliders", label: "Spending caps" }, { icon: "power", label: "Kill switch" }, { icon: "gauge", label: "Capped gas top-ups" }]}
            link={{ href: "/security", label: "See the limits" }}
          >
            <Suspense fallback={<PreviewPending title="Limits and switches" />}>
              <ControlsPreview />
            </Suspense>
          </Panel>
        </div>
      </section>

      <section className="section" id="how" aria-labelledby="how-title">
        <div className="wrap stack gap-lg">
          <header className="section-head">
            <h2 id="how-title">How a paid call works</h2>
            <p className="lede">{HOW_STEPS[2].body}</p>
          </header>
          <FlowSteps />
        </div>
      </section>

      <section className="section" id="proof" aria-labelledby="proof-heading">
        <div className="wrap stack gap-lg">
          <header className="section-head">
            <h2 id="proof-heading">What the chain shows so far</h2>
            <p className="lede">
              Outside proof is a settled payment whose payer, payee and signer are all wallets that are not on the published founder list. The project&apos;s own calls show that the parts work, and nothing about anyone else using them.
            </p>
            <div className="row">
              <ButtonLink href="/demo">Try a paid call</ButtonLink>
              <ButtonLink href="/evidence" variant="soft">
                See how it counts
              </ButtonLink>
            </div>
          </header>
          <RecordedCounts />
          <Suspense fallback={<ChainCountsPending />}>
            <ChainCounts />
          </Suspense>
          <ProofStrip rows={rows} sample={fork} own={content.ownAddresses} />
        </div>
      </section>

      <section className="section" id="problem" aria-labelledby="problem-title">
        <div className="wrap stack gap-lg">
          <header className="section-head">
            <h2 id="problem-title">An agent that needs a tool at run time has no good way to pay for it</h2>
            <p className="lede">And a builder has no good way to charge. These are the reasons.</p>
          </header>
          <ul className="grid-4">
            {PROBLEMS.map((p) => (
              <li key={p} className="card card-solid">
                {p}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="section" id="safety" aria-labelledby="safety-title">
        <div className="wrap stack gap-lg">
          <header className="section-head">
            <h2 id="safety-title">What the contracts and the keys can and cannot do</h2>
          </header>
          <ul className="grid-3">
            {SAFETY.map((s, i) => (
              <li key={s.title} className="card card-solid topic-card">
                <span className="topic">{SAFETY_ABOUT[i]}</span>
                <h3>{s.title}</h3>
                <p className="muted">{s.body}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="section" id="differs" aria-labelledby="differs-title">
        <div className="wrap stack gap-lg">
          <header className="section-head">
            <h2 id="differs-title">Others have parts of this. Here is what was checked.</h2>
            <p className="lede" data-testid="differs-intro">
              {renderInlineText(content.differs.intro)}
            </p>
          </header>
          <p className="banner banner-info">Sluice&apos;s scheme is an independent scheme. It is not an official x402 scheme, and nobody at x402 reviewed it.</p>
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
                {content.differs.rows.map((r) => (
                  <tr key={r.other}>
                    <td data-label="Other work" dangerouslySetInnerHTML={{ __html: renderInline(r.other, mdOptions) }} />
                    <td data-label="What the check shows" dangerouslySetInnerHTML={{ __html: renderInline(r.shows, mdOptions) }} />
                    <td data-label="How Sluice differs" dangerouslySetInnerHTML={{ __html: renderInline(r.differs, mdOptions) }} />
                    <td data-label="Unknown" dangerouslySetInnerHTML={{ __html: renderInline(r.unknown, mdOptions) }} />
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section className="section" id="risks" aria-labelledby="risks-title">
        <div className="wrap">
          <div className="callout" data-testid="risks-box">
            <p className="eye callout-eye">Honest risks</p>
            <h2 id="risks-title" className="callout-title">
              {QUSDC_FINDING.heading}
            </h2>
            <p>{QUSDC_FINDING.body}</p>
            <dl className="kv callout-kv">
              {QUSDC_FINDING.facts.map(([k, v]) => (
                <div key={k}>
                  <dt>{k}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
            </dl>
            <p>{QUSDC_FINDING.tested}</p>
            <p>
              <strong>What helps.</strong> {QUSDC_FINDING.advice}
            </p>
            <ul className="callout-list">
              {QUSDC_FINDING.others.map((o) => (
                <li key={o}>{o}</li>
              ))}
            </ul>
            <p>
              <strong>Limits in force on this site.</strong>
            </p>
            <ul className="callout-list" data-testid="risks-limits">
              {liveLimits(loadConfigFromProcess().sessionCapUnits).map((l) => (
                <li key={l}>{l}</li>
              ))}
            </ul>
            <p className="callout-links">
              <Link href="/docs/risks">Read all the risks</Link> <Link href="/security">Security and limits</Link> <Link href="/demo#risk">Run the risk check on any token</Link>
            </p>
          </div>
        </div>
      </section>

      <section className="section" id="status" aria-labelledby="status-title">
        <div className="wrap stack gap-lg">
          <header className="section-head">
            <h2 id="status-title">Where each part stands</h2>
          </header>
          <StatusGrid rows={rows} />
          <p className="muted status-note">
            A badge says Live only when the evidence file holds a verified mainnet row for it. Verified rows: mainnet {mainnet}{ownRowsPhrase(mainnet, own.mainnet)}; testnet {testnet}{ownRowsPhrase(testnet, own.testnet)}. &quot;Tested on a fork&quot; means a test ran it against a local copy of QIE mainnet.
          </p>
        </div>
      </section>

      <section className="section closing" aria-labelledby="closing-title">
        <div className="wrap">
          <div className="cta-band">
            <h2 id="closing-title">Put a price on a tool, or fund an agent</h2>
            <div className="cta-cards">
              <Link className="card card-solid closing-card" href="/builder">
                <span className="topic">For MCP builders</span>
                <h3>Put a price on a tool and watch the earnings</h3>
                <p className="muted">The builder dashboard reads the router, and the guide shows the SDK call to wrap a tool.</p>
              </Link>
              <Link className="card card-solid closing-card" href="/wallet">
                <span className="topic">For agents and their owners</span>
                <h3>Fund an agent and set its limits</h3>
                <p className="muted">Deposit QUSDC, authorise an agent key with a budget and an expiry, and revoke it at any time.</p>
              </Link>
            </div>
            <div className="hero-cta">
              <ButtonLink href="/demo">Try a paid call</ButtonLink>
              <ButtonLink href="/docs/spec" variant="soft">
                Read the spec
              </ButtonLink>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

/** A plain-text version of an inline Markdown run, for a paragraph the page controls: links become their labels. */
function renderInlineText(markdown: string): string {
  return markdown.replace(/\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/`/g, "");
}
