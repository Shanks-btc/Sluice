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
import { IDEA } from "../../../apps/web/src/content/copy";
import { faqItems } from "../../../apps/web/src/lib/faq";
import { safeEntries } from "../../../src/secret-paths";
import { claimParts, claimTypes, evidenceStats, heroLabel, transactionsLine } from "../../../apps/web/src/lib/evidence-stats";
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
    expect(evidenceStats(rows, [own])).to.deep.equal({ mainnet: 5, ownMainnet: 3, transactions: 3, settlementTxs: 3, outsidePayers: 1, deployed: true, settled: true });
    expect(evidenceStats([], [own])).to.deep.equal({ mainnet: 0, ownMainnet: 0, transactions: 0, settlementTxs: 0, outsidePayers: 0, deployed: false, settled: false });
  });

  it("shows the repository's own file as it is: the figures equal a count made here from docs/EVIDENCE.md", () => {
    const mainnet = parseEvidenceStrict(readFileSync(join(root, "docs", "EVIDENCE.md"), "utf8")).filter((r) => r.network === "mainnet");
    const settled = mainnet.filter((r) => r.event === "Settled");
    const stats = evidenceStats(content.evidence.rows, content.ownAddresses);
    expect(stats.mainnet).to.equal(mainnet.length);
    expect(stats.transactions).to.equal(new Set(mainnet.map((r) => r.hash)).size);
    expect(stats.settlementTxs).to.equal(new Set(settled.map((r) => r.hash)).size);
    expect(stats.outsidePayers).to.equal(new Set(settled.filter((r) => !content.ownAddresses.includes(r.who.toLowerCase())).map((r) => r.who.toLowerCase())).size);
  });

  it("counts transactions under the landing page's buttons, not rows, and says nothing with none", () => {
    expect(transactionsLine(0)).to.equal("");
    expect(transactionsLine(1)).to.equal("1 verified mainnet transaction on QIE.");
    expect(transactionsLine(10)).to.equal("10 verified mainnet transactions on QIE.");
  });

  it("labels the landing page Deployed only when a mainnet row shows the deployment, and never says it is live", () => {
    expect(heroLabel({ deployed: true }, 1990)).to.equal("Deployed on QIE mainnet · chain 1990");
    expect(heroLabel({ deployed: false }, 1990)).to.equal("Built for QIE mainnet · chain 1990");
    // A testnet row shows nothing about mainnet, and a settled payment is not a deployment.
    expect(heroLabel(evidenceStats([row({ network: "testnet", event: "Deployed" }), row()], []), 1990)).to.not.contain("Deployed");
    expect(heroLabel(evidenceStats(content.evidence.rows, content.ownAddresses), 1990)).to.equal("Deployed on QIE mainnet · chain 1990");
    // No page of the site calls the product or a part of it live on mainnet, or fork-tested.
    for (const file of ["app/page.tsx", "lib/evidence-stats.ts", "components/status-badge.tsx", "components/status-section.tsx", "components/footer.tsx"]) {
      expect(readFileSync(join(root, "apps", "web", "src", ...file.split("/")), "utf8").replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, ""), file).to.not.match(/Live on QIE|Tested on a fork/i);
    }
  });

  it("shows the count of verified mainnet transactions on the proof panel, from the evidence file, and no count of outside payers", () => {
    const page = readFileSync(join(root, "apps", "web", "src", "app", "page.tsx"), "utf8");
    expect(page).to.contain("label: `Verified mainnet transactions: ${stats.transactions}`");
    expect(page).to.not.match(/Outside payers|outsidePayers/);
    // The evidence page keeps the count of outside payers, zero or not.
    const tiles = readFileSync(join(root, "apps", "web", "src", "components", "evidence-view.tsx"), "utf8");
    expect(tiles).to.contain('label="Outside payers" value={stats.outsidePayers}');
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
      expect(panel.match(/\{ icon: /g)!.length, title).to.be.within(1, 3);
    }
  });

  it("leaves the message formats and the router's internals to the documents", () => {
    for (const file of ["app/page.tsx", "components/home/flow-steps.tsx", "components/home/previews.tsx", "components/footer.tsx"]) {
      expect(source(file), file).to.not.match(/EIP-712|x402|PaymentRequired|batchSettle|_meta/);
    }
  });
});

describe("Web interface: the questions and answers", () => {
  const faq = faqItems(readFileSync(join(root, "docs", "FAQ.md"), "utf8"));
  const answer = (question: string) => faq.find((q) => q.question === question)!.answer;

  it("answers what the landing page has to answer, the idea word for word", () => {
    expect(faq.map((q) => q.question)).to.include.members(["What is Sluice?", "How do payments settle?", "What are the fees and caps?", "What happens if the facilitator is down?", "What does the kill switch do?", "What is verified on-chain?", "How do I get paid as a builder?", "What are the current limits?"]);
    expect(answer("What is Sluice?")).to.equal(IDEA);
  });

  it("keeps every answer's paragraphs short, the idea apart", () => {
    for (const q of faq) {
      for (const paragraph of q.answer.split("\n\n").filter((p) => p !== IDEA)) {
        expect(paragraph.replace(/\[([^\]]*)\]\([^)]*\)/g, "$1").split(/\s+/).length, paragraph).to.be.at.most(25);
      }
    }
  });

  it("states the count of outside payers as the evidence file has it", () => {
    const stats = evidenceStats(content.evidence.rows, content.ownAddresses);
    expect(answer("What are the current limits?")).to.contain(`Outside payers in the recorded mainnet transactions so far: ${stats.outsidePayers}.`);
  });
});

describe("Web interface: what the product pages never say", () => {
  const src = join(root, "apps", "web", "src");
  const files = (dir: string): string[] =>
    safeEntries(join(src, dir)).flatMap((entry) => (entry.isDirectory() ? files(`${dir}/${entry.name}`) : /\.(ts|tsx)$/.test(entry.name) ? [`${dir}/${entry.name}`] : []));
  // The pages, their components and their words; comments are left out, and /docs and /security keep what is accurate there.
  const shown = ["app", "components", "content"].flatMap(files).filter((f) => !/security|app\/docs|doc-view/.test(f));
  const words = (file: string) => readFileSync(join(src, file), "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:])\/\/.*$/gm, "$1");

  it("looks at the pages' files", () => {
    expect(shown.length).to.be.greaterThan(30);
  });

  it("names no AI product or maker and no other project", () => {
    for (const file of shown) {
      expect(words(file), file).to.not.match(/\bClaude\b|Anthropic|AGENTS\.md|written by AI/i);
      expect(words(file), file).to.not.match(/PayEndpoint|Meter402|Turnpike|Semilla|Leash|AgentPay|x402-mcp|Cloudflare|SpendGrid|Qantara|Fluenci|OctopusWork/);
    }
  });

  it("has none of the wording that was taken out", () => {
    for (const file of shown) expect(words(file), file).to.not.match(/Not checked|Not read\b|Not examined|founder list|bug would stay(?!\.",)|not an official x402/i);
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
    expect(text).to.contain("Unreachable").and.to.contain("No data");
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
