import type { Metadata } from "next";
import { BuilderDashboard } from "../../components/builder-dashboard";
import { PageHead } from "../../components/page-head";
import { WalletProvider } from "../../components/providers";
import { CodeBlock } from "../../components/ui/code-block";
import { content } from "../../lib/content";

export const metadata: Metadata = {
  title: "Builders",
  description: "Earnings, recent settlements and the fee in effect, read from the router, and how to put a price on an MCP tool.",
};

const ONBOARDING = [
  { title: "Add the SDK", body: "Create a paywall in your MCP server with a facilitator's address and the router's." },
  { title: "Price a tool", body: "Register the tool through the paywall with a price in QUSDC and a payee." },
  { title: "Run your server", body: "A call without payment gets the price back. A call with a valid payment runs the tool and queues the payment." },
  { title: "Withdraw", body: "Settled earnings wait in the router. Withdraw them from your own wallet, on this page." },
] as const;

export default function BuilderPage() {
  return (
    <>
      <PageHead eyebrow="For MCP builders" title="Builder dashboard">
        <p>Read what the router holds for a builder, withdraw it, and see how to put a price on a tool. Reading needs no wallet.</p>
      </PageHead>
      <div className="wrap stack gap-xl page-body">
        <WalletProvider>
          <BuilderDashboard />
        </WalletProvider>
        <section className="stack gap-lg" id="wrap" aria-labelledby="wrap-title" data-testid="wrap-guide">
          <h2 id="wrap-title" className="h-section">Wrap your tool</h2>
          <p className="muted">
            Add the SDK to an MCP server and register each paid tool through the paywall. A call without payment gets the price back. A call with a valid payment runs the tool and queues the payment. This is the SDK&apos;s own call, written the way the example paid tools use it, and a test type-checks it against the SDK.
          </p>
          <div className="wrap-columns">
            <div className="card card-solid">
              <ol className="steps steps-lined" aria-label="Setting up a paid tool">
                {ONBOARDING.map((s, i) => (
                  <li key={s.title}>
                    <span className="step-dot" aria-hidden="true">{i + 1}</span>
                    <span>
                      <strong>{s.title}</strong>
                      <span className="muted">{s.body}</span>
                    </span>
                  </li>
                ))}
              </ol>
            </div>
            <CodeBlock code={content.snippets.wrapTool} title="wrap-tool.ts" testid="wrap-snippet" />
          </div>
          <div className="stats">
            <div className="card card-solid topic-card">
              <span className="topic">Price</span>
              <h3 className="mono-title">price: &quot;0.01&quot;</h3>
              <p className="muted">A decimal in QUSDC with at most six places. Each call that is paid for pays exactly this.</p>
            </div>
            <div className="card card-solid topic-card">
              <span className="topic">Payee</span>
              <h3 className="mono-title">payee: &quot;0x…&quot;</h3>
              <p className="muted">
                An address. A <code>.qie</code> name needs a resolver you supply, because no documented on-chain read for QIE ID names was found.
              </p>
            </div>
            <div className="card card-solid topic-card">
              <span className="topic">Where to read more</span>
              <h3 className="mono-title">The documents</h3>
              <p className="muted">
                See the <a className="link" href="/docs/sdk">SDK document</a> and the <a className="link" href="/docs/facilitator">facilitator document</a>.
              </p>
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
