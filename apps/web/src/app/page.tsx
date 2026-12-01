import type { Metadata } from "next";
import { Suspense } from "react";
import { FaqList } from "../components/doc-view";
import { FlowSteps } from "../components/home/flow-steps";
import { ControlsPreview, HealthPreview, PreviewPending, SnippetPreview, ToolsPreview } from "../components/home/previews";
import { ProofStrip } from "../components/proof-strip";
import { ButtonLink } from "../components/ui/button";
import { GrainShape } from "../components/ui/grain-shape";
import { Icon } from "../components/ui/icons";
import { Panel } from "../components/ui/panel";
import { Pill } from "../components/ui/pill";
import { Tabs } from "../components/ui/tabs";
import { IDEA_SENTENCES, SAFETY_CONTROLS, WHY_SLUICE } from "../content/copy";
import { content, docBySlug, fork } from "../lib/content";
import { evidenceStats, heroLabel, transactionsLine } from "../lib/evidence-stats";
import { faqItems } from "../lib/faq";
import { MAINNET } from "../lib/networks";

export const metadata: Metadata = { alternates: { canonical: "/" } };

export default function Landing() {
  const rows = content.evidence.rows;
  const stats = evidenceStats(rows, content.ownAddresses);
  const line = transactionsLine(stats.transactions);
  const questions = faqItems(docBySlug("faq")?.markdown ?? "");
  return (
    <div className="landing">
      <section className="hero">
        <div className="hero-shapes" aria-hidden="true">
          <GrainShape kind="step" tone="sky" className="hero-shape hero-shape-left" />
          <GrainShape kind="chevron" tone="accent" className="hero-shape hero-shape-right" />
          <GrainShape kind="gate" tone="ice" className="hero-shape hero-shape-low" />
        </div>
        <div className="wrap hero-inner">
          <span className="orb" aria-hidden="true" />
          <Pill href="/evidence" squares testid="hero-pill">
            {heroLabel(stats, MAINNET.chainId)}
          </Pill>
          <h1 className="display">
            <span>Builders get paid.</span> <span>Agents pay per request.</span>
          </h1>
          <p className="hero-sub">Let AI agents pay for your MCP tools per request, in QUSDC on QIE. No subscriptions, no API keys.</p>
          <div className="hero-cta">
            <ButtonLink href="/demo">Try a paid call</ButtonLink>
            <ButtonLink href="/docs" variant="soft">
              Read the docs
            </ButtonLink>
          </div>
          {line ? (
            <p className="hero-line" data-testid="hero-line">
              <a href="#proof">{line}</a>
            </p>
          ) : null}
        </div>
      </section>

      <section className="statement" aria-labelledby="statement-title">
        <div className="wrap">
          <h2 id="statement-title" className="sr-only">
            What Sluice is
          </h2>
          <p data-testid="idea">
            <span>{IDEA_SENTENCES[0]}</span> <span>{IDEA_SENTENCES[1]}</span>
          </p>
        </div>
      </section>

      <section className="section tour" id="tour" aria-labelledby="tour-title">
        <div className="wrap stack gap-lg">
          <h2 id="tour-title" className="section-title">
            See the product
          </h2>
          <Tabs
            label="Product tour"
            testPrefix="tour-"
            testid="tour-tabs"
            className="tour-tabs"
            items={[
              { id: "code", label: "Builder code", icon: "code", panel: <div className="stage"><SnippetPreview /></div> },
              { id: "limits", label: "Agent limits", icon: "sliders", panel: <div className="stage"><Suspense fallback={<PreviewPending title="Limits and switches" />}><ControlsPreview /></Suspense></div> },
              { id: "status", label: "Live status", icon: "gauge", panel: <div className="stage"><Suspense fallback={<PreviewPending title="Services" />}><HealthPreview /></Suspense></div> },
            ]}
          />
        </div>
      </section>

      <section className="section" id="product" aria-labelledby="product-title">
        <div className="wrap panels">
          <h2 id="product-title" className="section-title">
            One paid call, start to finish
          </h2>
          <Panel
            id="get-paid"
            title="Get paid as a builder"
            text="Put a price on your MCP tool and withdraw your earnings anytime."
            features={[{ icon: "sliders", label: "Your price" }, { icon: "code", label: "SDK paywall" }, { icon: "wallet", label: "Withdraw anytime" }]}
            link={{ href: "/builder", label: "Wrap a tool" }}
          >
            <Suspense fallback={<PreviewPending title="Priced tools" />}>
              <ToolsPreview />
            </Suspense>
          </Panel>
          <Panel
            id="how"
            flip
            title="How a paid call works"
            text="An agent calls a priced tool, signs once, and gets the result."
            features={[{ icon: "bolt", label: "HTTP 402-style" }, { icon: "coins", label: "Paid in QUSDC" }, { icon: "key", label: "No API key" }]}
            link={{ href: "/demo", label: "Try a paid call" }}
          >
            <FlowSteps />
          </Panel>
          <Panel
            id="proof"
            title="Proof on QIE mainnet"
            text="Each recorded transaction links to the explorer, so anyone can check it."
            features={[{ icon: "document", label: `Verified mainnet transactions: ${stats.transactions}` }, { icon: "checkCircle", label: `Settlements: ${stats.settlementTxs}` }]}
            link={{ href: "/evidence", label: "See the evidence" }}
          >
            <ProofStrip rows={rows} sample={fork} own={content.ownAddresses} limit={4} />
          </Panel>
        </div>
      </section>

      <section className="section why" aria-labelledby="why-title">
        <div className="wrap stack gap-lg">
          <h2 id="why-title" className="section-title">
            Why Sluice
          </h2>
          <ul className="why-strip" data-testid="why-strip">
            {WHY_SLUICE.map((item) => (
              <li key={item.title}>
                <h3>{item.title}</h3>
                <p className="muted">{item.body}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="section safety" aria-labelledby="safety-title">
        <div className="wrap">
          <div className="safety-card" data-testid="safety-card">
            <h2 id="safety-title">Safety controls</h2>
            <p className="muted">Controls built into the contracts and the facilitator.</p>
            <ul className="safety-chips">
              {SAFETY_CONTROLS.map((c) => (
                <li key={c.label}>
                  <Icon name={c.icon} />
                  {c.label}
                </li>
              ))}
            </ul>
            <ButtonLink href="/security" variant="soft">
              Security and known limits
            </ButtonLink>
          </div>
        </div>
      </section>

      <section className="section faq" id="faq" aria-labelledby="faq-title">
        <div className="wrap faq-wrap stack gap-lg">
          <h2 id="faq-title" className="section-title">
            Questions
          </h2>
          <FaqList items={questions} />
        </div>
      </section>
    </div>
  );
}
