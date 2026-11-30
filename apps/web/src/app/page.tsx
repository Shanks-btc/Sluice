import type { Metadata } from "next";
import { Suspense } from "react";
import { FlowSteps } from "../components/home/flow-steps";
import { ControlsPreview, PreviewPending, ToolsPreview } from "../components/home/previews";
import { ProofStrip } from "../components/proof-strip";
import { ButtonLink } from "../components/ui/button";
import { GrainShape } from "../components/ui/grain-shape";
import { Panel } from "../components/ui/panel";
import { Pill } from "../components/ui/pill";
import { IDEA_SENTENCES } from "../content/copy";
import { content, fork } from "../lib/content";
import { evidenceStats, heroLabel } from "../lib/evidence-stats";
import { MAINNET } from "../lib/networks";

export const metadata: Metadata = { alternates: { canonical: "/" } };

export default function Landing() {
  const rows = content.evidence.rows;
  const stats = evidenceStats(rows, content.ownAddresses);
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

      <section className="section" id="product" aria-labelledby="product-title">
        <div className="wrap panels">
          <h2 id="product-title" className="section-title">
            One paid call, start to finish
          </h2>
          <Panel
            id="how"
            title="Pay per request"
            text="An agent calls a priced tool, signs once, and gets the result."
            features={[{ icon: "bolt", label: "HTTP 402-style" }, { icon: "coins", label: "Paid in QUSDC" }, { icon: "key", label: "No API key" }]}
            link={{ href: "/demo", label: "Try a paid call" }}
          >
            <FlowSteps />
          </Panel>
          <Panel
            id="get-paid"
            flip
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
            id="verify"
            title="Verify every payment"
            text="Each recorded payment links to a QIE transaction you can check yourself."
            features={[{ icon: "external", label: "Explorer links" }, { icon: "checkCircle", label: "Re-check command" }, { icon: "user", label: `Outside payers: ${stats.outsidePayers}` }]}
            link={{ href: "/evidence", label: "See the evidence" }}
          >
            <ProofStrip rows={rows} sample={fork} own={content.ownAddresses} limit={4} />
          </Panel>
          <Panel
            id="control"
            flip
            title="Stay in control"
            text="Set limits for each agent key, and keep deposits small: QUSDC’s admin can burn balances."
            features={[{ icon: "sliders", label: "Spending caps" }, { icon: "power", label: "Kill switch" }, { icon: "gauge", label: "Capped top-ups" }]}
            link={{ href: "/security", label: "See the limits" }}
          >
            <Suspense fallback={<PreviewPending title="Limits and switches" />}>
              <ControlsPreview />
            </Suspense>
          </Panel>
        </div>
      </section>
    </div>
  );
}
