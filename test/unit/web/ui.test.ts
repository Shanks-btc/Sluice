// The new interface's own logic: the figures counted from evidence rows, what may be labelled Live, what the header's status light and the
// health cards may show as working, the tool filter, and the code colouring. The pages' words and links are covered by the other web tests.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect } from "chai";
import { parseEvidenceStrict } from "../../../src/evidence";
import type { EvidenceRow } from "../../../src/evidence";
import { HealthCards, healthViews } from "../../../apps/web/src/components/health-cards";
import { frameLabel } from "../../../apps/web/src/components/ui/framed-mock";
import { ToolCard } from "../../../apps/web/src/components/ui/tool-card";
import { content } from "../../../apps/web/src/lib/content";
import { claimParts, claimTypes, evidenceStats, heroLabel } from "../../../apps/web/src/lib/evidence-stats";
import { highlight } from "../../../apps/web/src/lib/highlight";
import { dotFor, dotLabel } from "../../../apps/web/src/lib/network-status";
import type { ServiceStatus } from "../../../apps/web/src/lib/service-status";
import { categoriesOf, filterTools } from "../../../apps/web/src/lib/tool-catalogue";
import { h, html, textOf } from "../../../apps/web/test-support/render";

const root = join(__dirname, "..", "..", "..");
const own = `0x${"aa".repeat(20)}`;
const outside = `0x${"bb".repeat(20)}`;
const row = (over: Partial<EvidenceRow> = {}): EvidenceRow => ({ network: "mainnet", date: "2026-12-01T10:00:00Z", event: "Settled", hash: `0x${"1".repeat(64)}`, block: "1", contract: own, amount: "0.010000", who: own, ...over });

describe("Web interface: the figures from the evidence rows", () => {
  it("counts rows, settlement transactions and outside payers, one transaction with two claims once", () => {
    const rows = [
      row({ event: "Deployed", amount: "—" }),
      row({ claim: "settle-batch" }),
      row({ claim: "paid-call-settlement (tool dex_quote)" }),
      row({ hash: `0x${"2".repeat(64)}`, who: outside }),
      row({ hash: `0x${"3".repeat(64)}`, who: outside }),
      row({ network: "testnet", hash: `0x${"4".repeat(64)}`, who: outside }),
    ];
    expect(evidenceStats(rows, [own])).to.deep.equal({ mainnet: 5, ownMainnet: 3, settlementTxs: 3, outsidePayers: 1, deployed: true, settled: true });
    expect(evidenceStats([], [own])).to.deep.equal({ mainnet: 0, ownMainnet: 0, settlementTxs: 0, outsidePayers: 0, deployed: false, settled: false });
  });

  it("shows the repository's own file as it is: the figures equal a count made here from docs/EVIDENCE.md", () => {
    const mainnet = parseEvidenceStrict(readFileSync(join(root, "docs", "EVIDENCE.md"), "utf8")).filter((r) => r.network === "mainnet");
    const settled = mainnet.filter((r) => r.event === "Settled");
    const stats = evidenceStats(content.evidence.rows, content.ownAddresses);
    expect(stats.mainnet).to.equal(mainnet.length);
    expect(stats.settlementTxs).to.equal(new Set(settled.map((r) => r.hash)).size);
    expect(stats.outsidePayers).to.equal(new Set(settled.filter((r) => !content.ownAddresses.includes(r.who.toLowerCase())).map((r) => r.who.toLowerCase())).size);
  });

  it("labels the landing page Live only when mainnet rows show both a deployment and a settled payment", () => {
    expect(heroLabel({ deployed: true, settled: true }, 1990)).to.equal("Live on QIE mainnet · chain 1990");
    for (const missing of [{ deployed: false, settled: true }, { deployed: true, settled: false }, { deployed: false, settled: false }]) {
      expect(heroLabel(missing, 1990)).to.equal("Built for QIE mainnet · chain 1990");
    }
    // A testnet row shows nothing about mainnet.
    expect(heroLabel(evidenceStats([row({ network: "testnet", event: "Deployed" }), row({ network: "testnet" })], []), 1990)).to.not.contain("Live");
  });

  it("groups rows by claim type, keeping what the recorder added in brackets apart", () => {
    expect(claimParts({ claim: "paid-call-settlement (tool dex_quote)", event: "Settled" })).to.deep.equal({ type: "paid-call-settlement", detail: "tool dex_quote" });
    expect(claimParts({ claim: "settle-batch", event: "Settled" })).to.deep.equal({ type: "settle-batch", detail: "" });
    expect(claimParts({ event: "Settled" })).to.deep.equal({ type: "Settled", detail: "" });
    expect(claimTypes([{ claim: "a (x)", event: "E" }, { claim: "b", event: "E" }, { claim: "a (y)", event: "E" }])).to.deep.equal([{ type: "a", count: 2 }, { type: "b", count: 1 }]);
  });
});

describe("Web interface: the landing page stays short", () => {
  const source = (path: string) => readFileSync(join(root, "apps", "web", "src", ...path.split("/")), "utf8");
  const words = (s: string) => s.trim().split(/\s+/).length;

  it("has one short line under the headline, and at most four panels of a title, one sentence and three chips", () => {
    const page = source("app/page.tsx");
    expect(page).to.contain('<p className="hero-sub">Let AI agents pay for your MCP tools per request, in QUSDC on QIE. No subscriptions, no API keys.</p>');
    const panels = page.split("<Panel").slice(1);
    expect(panels.length).to.be.within(1, 4);
    for (const panel of panels) {
      const title = /title="([^"]+)"/.exec(panel)![1]!;
      const text = /text="([^"]+)"/.exec(panel)![1]!;
      expect(words(title), title).to.be.at.most(8);
      expect(words(text), text).to.be.at.most(25);
      expect(text.match(/[.!?](\s|$)/g), text).to.have.length(1);
      expect(panel.match(/\{ icon: /g), title).to.have.length(3);
    }
  });

  it("leaves the message formats and the router's internals to the documents", () => {
    for (const file of ["app/page.tsx", "components/home/flow-steps.tsx", "components/home/previews.tsx", "components/footer.tsx"]) {
      expect(source(file), file).to.not.match(/EIP-712|x402|PaymentRequired|batchSettle|_meta/);
    }
  });
});

describe("Web interface: what may be shown as working", () => {
  const mainnet = { chainId: 1990, realFunds: true, production: true };
  const base = (over: Partial<ServiceStatus> = {}): ServiceStatus => ({
    checkedAt: 1_800_000_000_000,
    chainId: 1990,
    network: "QIE mainnet",
    realFunds: true,
    overall: "operational",
    problems: [],
    facilitator: { configured: true, reachable: true, ok: true, chainId: 1990, chainMatches: true, routerMatches: true, killSwitch: false, lowBalance: false, draining: false, storeHealthy: true, queued: 0, inFlight: 0, oldestInFlightAgeSeconds: 0, relayerBalanceWei: "100000000000000000", alerts: [], lastSettled: null },
    tools: { configured: true, reachable: true, chainMatches: true, routerMatches: true, tools: [] },
    rpc: { endpoints: [{ host: "a", ok: true, ms: 1 }], healthy: 1 },
    ...over,
  });

  it("lights the header green only for a reading that found everything working", () => {
    expect(dotFor(mainnet, base()).state).to.equal("ok");
    expect(dotFor(mainnet, base({ overall: "degraded" })).state).to.equal("warn");
    for (const status of [base({ overall: "down" }), base({ overall: "not_configured" }), null]) expect(dotFor(mainnet, status).state).to.equal("neutral");
    expect(dotFor(mainnet, base({ overall: "down" })).text).to.contain("not answering");
  });

  it("calls it Mainnet only for QIE mainnet with real funds, and Local only outside a production build", () => {
    expect(dotLabel(mainnet)).to.equal("Mainnet");
    expect(dotLabel({ ...mainnet, production: false })).to.equal("Mainnet");
    expect(dotLabel({ chainId: 1990, realFunds: false, production: false })).to.equal("Local");
    expect(dotLabel({ chainId: 1983, realFunds: false, production: true })).to.equal("Testnet");
    // A published build set to anything else is neither: it is not on mainnet, and it is not somebody's local machine.
    for (const network of [{ chainId: 1990, realFunds: false }, { chainId: 31337, realFunds: false }]) {
      expect(dotLabel({ ...network, production: true })).to.equal("Test chain");
    }
    expect(frameLabel(true)).to.equal("Live");
    expect(frameLabel(false)).to.equal("Sandbox");
  });

  it("shows a service that did not answer as unreachable, and what it would have reported as not read", () => {
    const status = base({ overall: "down", facilitator: { configured: true, reachable: false, reason: "x" }, tools: { configured: true, reachable: false, reason: "y" }, rpc: { endpoints: [{ host: "a", ok: false, ms: 1 }], healthy: 0 } });
    const cards = healthViews(status);
    expect(cards.map((c) => c.id)).to.deep.equal(["facilitator", "tools", "relayer", "kill", "queue", "rpc"]);
    expect(cards.filter((c) => c.state === "ok")).to.deep.equal([]);
    const text = textOf(h(HealthCards, { status }));
    expect(text).to.contain("Unreachable").and.to.contain("Not read");
    expect(text).to.not.contain("Off");
  });

  it("warns for the kill switch and a low relayer, in words as well as colour", () => {
    const f = base().facilitator as Extract<ServiceStatus["facilitator"], { reachable: true }>;
    const cards = healthViews(base({ overall: "degraded", facilitator: { ...f, killSwitch: true, lowBalance: true } }));
    expect(cards.find((c) => c.id === "kill")).to.include({ state: "warn", value: "On" });
    expect(cards.find((c) => c.id === "relayer")).to.include({ state: "warn" });
    expect(cards.find((c) => c.id === "relayer")?.note).to.contain("Below");
  });
});

describe("Web interface: choosing a tool", () => {
  const tools = [{ name: "token_risk_check" }, { name: "dex_quote" }, { name: "contract_lookup" }, { name: "something_else" }];

  it("filters by group and by the words typed, and changes no name", () => {
    expect(categoriesOf(tools)).to.deep.equal(["All", "Risk", "Prices", "Contracts", "Other"]);
    expect(categoriesOf(tools.slice(0, 1))).to.deep.equal(["All", "Risk"]);
    expect(filterTools(tools, "All", "")).to.deep.equal(tools);
    expect(filterTools(tools, "Prices", "")).to.deep.equal([{ name: "dex_quote" }]);
    expect(filterTools(tools, "All", "risk check")).to.deep.equal([{ name: "token_risk_check" }]);
    expect(filterTools(tools, "Risk", "dex")).to.deep.equal([]);
  });

  it("names a card that is chosen from by the tool and its price", () => {
    const out = html(h(ToolCard, { name: "dex_quote", price: "0.002", select: { group: "g", checked: true, onSelect: () => undefined } }));
    expect(out).to.contain('type="radio"').and.to.contain("dex_quote: 0.002 QUSDC").and.to.contain("aria-labelledby");
    // A card with no count that was read shows none.
    expect(textOf(h(ToolCard, { name: "dex_quote", price: "0.002" }))).to.not.match(/settle/i);
  });
});

describe("Web interface: the code colouring", () => {
  it("only splits the text: joined back it is the sample, character for character", () => {
    for (const code of [content.snippets.wrapTool, "", "const a = 'x'; // done\n/* b */ `c ${d}` 12", "no tokens here: ?!"]) {
      expect(highlight(code).map((t) => t.text).join("")).to.equal(code);
    }
  });

  it("marks comments, strings, keywords and numbers", () => {
    const kinds = Object.fromEntries(highlight('const port = 3402; // serve\nrun("x")').map((t) => [t.text, t.kind]));
    expect(kinds).to.include({ const: "keyword", "3402": "number", "// serve": "comment", '"x"': "string" });
  });
});
