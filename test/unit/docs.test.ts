// The README and the other documents, held to what the code, the tests and the chain data can show.
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect } from "chai";
import { BANNED, checkStatusTable, parseStatusTable, scanClaims, scanLiveWord, STATUSES } from "../../src/claims";
import type { StatusRow } from "../../src/claims";
import { parseEvidenceStrict } from "../../src/evidence";
import { VAULT_RECORD_PATH, explorerShowsVault } from "../../src/vault-record";
import { founderAddresses, ownRowCount, parseFounderList } from "../../src/summary";
import { CLAIM_TYPES } from "../../src/recorder";
import { safeEntries, safeReaddir } from "../../src/secret-paths";
import { FACILITATOR_LIMITS } from "../../apps/web/src/content/copy";
import { MUTATIONS } from "../../scripts/mutation-check";
import { WEB_MUTATIONS } from "../../scripts/mutation-web";
import { LIVE_MUTATIONS } from "../../scripts/mutation-live";
import type { EvidenceRow } from "../../src/evidence";
import {
  BATCH_SIZES,
  formatGwei,
  formatMicro,
  parseGasReport,
  qieCost,
  renderGasReport,
  SIGNED_START_GAS,
  SINGLE_OPERATIONS,
  START_APPROVE_GAS_LIMIT,
  START_DEPOSIT_GAS_LIMIT,
  usdCost,
  withCommas,
} from "../../src/gas";
import { ONBOARD_APPROVE_GAS, ONBOARD_DEPOSIT_GAS } from "@sluice/sdk";

const root = join(__dirname, "..", "..");
// Line endings are LF here whatever git's autocrlf did to the checkout, so the comparisons below do not depend on it.
const read = (path: string) => readFileSync(join(root, path), "utf8").replace(/\r\n/g, "\n");
const README = read("README.md");
const evidenceRows = parseEvidenceStrict(read("docs/EVIDENCE.md"));
const vaultShown = explorerShowsVault(read(VAULT_RECORD_PATH)) !== null;
const mainnetRows = evidenceRows.filter((r) => r.network === "mainnet").length;
const testnetRows = evidenceRows.filter((r) => r.network === "testnet").length;
/** The day the founder's own spare wallet paid for `token_risk_check` in the web app, 0.01 QUSDC, and the rows the recorder wrote for it. */
const WEB_PAYMENT_DAY = "2026-12-02";
const webPaymentRows = evidenceRows.filter((r) => r.network === "mainnet" && r.date.startsWith(WEB_PAYMENT_DAY) && ["deposit", "paid-call-settlement (tool token_risk_check)", "settle-batch"].includes(r.claim ?? ""));
const FOUNDER_DESCRIPTION =
  "Payment middleware that lets MCP builders get paid, with an MCP-compatible wallet so AI agents can pay for the tools and services they use. Agents pay per request on QIE using HTTP 402-style payments, in QUSDC, with no manual subscriptions or API keys.";
const slug = (heading: string) => heading.toLowerCase().replace(/[^a-z0-9 -]/g, "").replace(/ /g, "-");

/** Everything under a "## Heading", up to the next "## ". */
function section(markdown: string, heading: string): string {
  const lines = markdown.split("\n");
  const start = lines.findIndex((l) => l === `## ${heading}`);
  if (start === -1) throw new Error(`no section ${heading}`);
  const end = lines.findIndex((l, i) => i > start && l.startsWith("## "));
  return lines.slice(start + 1, end === -1 ? undefined : end).join("\n");
}

describe("Docs: the files that must exist", () => {
  for (const file of [
    "README.md",
    "SECURITY.md",
    "docs/PRIOR-WORK.md",
    "docs/WEB-APP.md",
    "docs/TESTING.md",
    "docs/GOING-LIVE.md",
    "docs/LAYOUT.md",
    "LICENSE",
    "AGENTS.md",
    "DECISIONS.md",
    ".env.example",
    ".gitignore",
    "docs/EVIDENCE.md",
    "docs/RISKS.md",
    "docs/GAS.md",
    "docs/SPEC.md",
    "docs/spec-vectors.json",
    "docs/FOUNDER-LOG.md",
    "docs/founder-wallets.json",
    "docs/PREBUILD-VERIFICATION.md",
    "docs/DEPLOY-WEB.md",
    "docs/DEPLOY-FACILITATOR.md",
    "docs/DEPLOY-TOOL-SERVER.md",
    "docs/MAINNET-RUNBOOK.md",
    "docs/REHEARSAL.md",
    "docs/REAL-CLIENT-TEST.md",
    "docs/HOSTING-VERCEL.md",
    "docs/HOSTED-PAID-CALL.md",
    "docs/TRY-IT-BUILDER.md",
    "docs/TRY-IT-AGENT.md",
    "docs/OUTREACH.md",
    "docs/FAQ.md",
    "design/PALETTE.md",
    "apps/web/package.json",
    "packages/sdk/README.md",
    "packages/facilitator/README.md",
    "packages/proxy/README.md",
    "packages/wallet-mcp/README.md",
    "examples/paid-tools/README.md",
  ]) {
    it(`${file} exists and is not empty`, () => {
      expect(existsSync(join(root, file)), file).to.equal(true);
      expect(read(file).trim().length, file).to.be.greaterThan(50);
    });
  }

  it("the licence is MIT and the README says so", () => {
    expect(read("LICENSE")).to.match(/^MIT License/);
    expect(subsection(README, "License")).to.contain("MIT");
    expect(JSON.parse(read("package.json")).license).to.equal("MIT");
  });

  it("the working rules come first in AGENTS.md and the decisions are listed in DECISIONS.md", () => {
    expect(read("AGENTS.md")).to.match(/Working rules/);
    const decisions = read("DECISIONS.md");
    expect(decisions).to.match(/^# Decisions I made/m);
    expect((decisions.match(/^\d+\. \*\*/gm) ?? []).length).to.be.greaterThan(30);
  });
});

/** Everything under a "### Heading", up to the next heading of that level or a higher one. */
function subsection(markdown: string, heading: string): string {
  const lines = markdown.split("\n");
  const start = lines.findIndex((l) => l === `### ${heading}`);
  if (start === -1) throw new Error(`no subsection ${heading}`);
  const end = lines.findIndex((l, i) => i > start && /^#{2,3} /.test(l));
  return lines.slice(start + 1, end === -1 ? undefined : end).join("\n");
}

describe("Docs: the README's sections", () => {
  const headings = README.split("\n").filter((l) => /^## /.test(l)).map((l) => l.slice(3));
  const webSource = (path: string) => read(`apps/web/src/${path}`);

  it("opens with the title, the banner, the idea word for word, the links and the first picture", () => {
    const VIDEO = "https://www.youtube.com/watch?v=zvELVn8rNxU";
    const blocks = README.split("\n## For judges")[0]!.trim().split("\n\n");
    // The founder took out the one line that stood between the banner and the idea (the package's description, commit 64c4ee7), so the
    // idea follows the banner. Nothing else is allowed between them: seven blocks, each as it was.
    expect(blocks).to.have.length(7);
    expect(blocks[0]).to.equal("# Sluice");
    expect(blocks[1]).to.match(/^!\[[^\]]+\]\(docs\/images\/banner\.png\)$/);
    expect(blocks[2], "the founder's description, unchanged").to.equal(FOUNDER_DESCRIPTION);
    for (const link of ["https://sluice-psi.vercel.app", "https://sluice-facilitator.vercel.app/health", "https://sluice-tools.vercel.app/health", "https://github.com/Shanks-btc/Sluice"]) expect(blocks[3]).to.contain(`(${link})`);
    // The demo video exists, so the words that said it was coming are now its link, and nothing else on the line changed.
    expect(blocks[3]).to.match(/ · \[Demo video\]\(https:\/\/www\.youtube\.com\/watch\?v=zvELVn8rNxU\)$/);
    expect(blocks[4], "the line that says to watch the demo, right under the links").to.equal(`**Watch the demo:** [Sluice demo on YouTube](${VIDEO})`);
    expect(blocks[5]).to.match(/^!\[[^\]]+\]\(docs\/images\/hero\.png\)$/);
    expect(blocks[6], "the thumbnail that leads to the video, above the box for judges").to.equal(`[![Watch the Sluice demo on YouTube](docs/images/video-thumbnail.png)](${VIDEO})`);
    // The box for judges: each row has somewhere to go that exists.
    const judges = section(README, "For judges");
    const asked = [...judges.matchAll(/^\| ([^|]+?) \| ([^|]+) \|$/gm)].filter((m) => m[1] !== "What you want" && !/^-+$/.test(m[1] as string));
    expect(asked.map((m) => m[1])).to.deep.equal(["Live app", "Demo video", "Proof", "Re-check it yourself", "Limits and risks", "Prior work"]);
    for (const needle of ["(https://sluice-psi.vercel.app)", `(${VIDEO})`, "(https://sluice-psi.vercel.app/evidence)", "(docs/EVIDENCE.md)", "`pnpm evidence:check`", "needs no keys", "(SECURITY.md)", "(https://sluice-psi.vercel.app/security)", "(docs/PRIOR-WORK.md)"]) expect(judges, needle).to.contain(needle);
    // A link to a file has to reach a file that exists, and a link to a place in the README has to reach one of its headings.
    for (const target of [...judges.matchAll(/\]\(([^)\s]+)\)/g)].map((m) => m[1] as string).filter((t) => !/^https?:/.test(t))) {
      if (target.startsWith("#")) expect(headings.map(slug), target).to.include(target.slice(1));
      else expect(existsSync(join(root, target)), target).to.equal(true);
    }
    expect(judges, "the limits are one link away").to.contain("[Known limits](#known-limits)");
  });

  it("has exactly the required sections, in order", () => {
    expect(headings).to.deep.equal([
      "For judges",
      "What is proven",
      "Contents",
      "Try it in 2 minutes",
      "The problem",
      "What Sluice does",
      "How it works",
      "Architecture",
      "Core components",
      "What the server does, and what it never does",
      "What QIE provides",
      "Current status",
      "Safety and tests",
      "Quick start",
      "Environment variables",
      "Repository layout",
      "Known limits",
      "Roadmap",
      "Built at QIE Hackathon 3.0",
    ]);
  });

  it("lists every section in the contents, with links that point at real headings", () => {
    const links = [...section(README, "Contents").matchAll(/^- \[([^\]]+)\]\(#([^)]+)\)$/gm)].map((m) => [m[1], m[2]]);
    expect(links.map((l) => l[0])).to.deep.equal(headings.filter((h) => h !== "Contents"));
    expect(links[0]![0], "the box for judges comes first, where its section is").to.equal("For judges");
    for (const [name, anchor] of links) expect(anchor, name).to.equal(slug(name as string));
    for (const [name, anchor] of links) {
      expect(headings.map(slug), `${name} -> #${anchor}`).to.include(anchor);
    }
  });

  it("walks through the demo with the words the demo page really has, and gives one local command", () => {
    const body = section(README, "Try it in 2 minutes");
    expect(body).to.contain("| # | Do | See |");
    expect([...body.matchAll(/^\| (\d+) \|/gm)].map((m) => Number(m[1]))).to.deep.equal([1, 2, 3, 4, 5, 6]);
    const demo = ["components/demo-tabs.tsx", "components/demo-simulation.tsx", "components/live-demo.tsx", "components/paid-call-panel.tsx"].map(webSource).join("\n");
    for (const label of ["Real payment", "Sandbox (no funds)", "Run the walkthrough", "Review deposit", "Review payment"]) {
      expect(body, label).to.contain(label);
      expect(demo, label).to.contain(label);
    }
    for (const step of ["Connect", "Deposit", "Call", "Result"]) expect(demo, step).to.contain(`label: "${step}"`);
    expect(body).to.contain("\npnpm install; pnpm build; pnpm web:dev\n");
    // The note says what has been tried with a real wallet: once, the founder's own spare wallet, as the evidence file holds it. It does not say none.
    expect(body).to.contain("real QUSDC").and.to.contain("One real wallet has been tried with these pages, the founder's own spare wallet, for one 0.01 QUSDC `token_risk_check` payment on 2026-12-02");
    expect(body).to.not.contain("No real wallet has been tried");
  });

  it("states three problems", () => {
    expect(section(README, "The problem").split("\n").filter((l) => l.startsWith("- "))).to.have.length(3);
    // Two lines after them say who it is for, from facts the README states elsewhere.
    const who = section(README, "The problem").trim().split("\n\n").slice(-2) as [string, string];
    expect(who[0]).to.match(/^\*\*MCP builders\*\* get a paywall/).and.to.contain("a price in QUSDC").and.to.contain("a payee").and.to.contain("withdraw");
    expect(who[1]).to.match(/^\*\*Agent owners\*\* keep control/).and.to.contain("a budget").and.to.contain("a cap per call").and.to.contain("an expiry").and.to.contain("a tool list").and.to.contain("revoke");
    expect(section(README, "What Sluice does")).to.contain("withdraw your earnings anytime");
    expect(section(README, "What the server does, and what it never does")).to.contain("Revoking takes effect at once");
  });

  it("states four principles, each with a sentence the web app itself shows", () => {
    const body = section(README, "What Sluice does");
    const rows = [...body.matchAll(/^\| ([A-Z][^|]+) \| ([^|]+) \|$/gm)].map((m) => [m[1]!.trim(), m[2]!.trim()]).filter(([name]) => name !== "Principle");
    expect(rows.map((r) => r[0])).to.deep.equal(["Pay per request", "Get paid as a builder", "Verify every payment", "Stay in control"]);
    const shown = webSource("app/page.tsx") + webSource("content/copy.ts");
    for (const [name, sentence] of rows) expect(shown, name).to.contain(sentence);
  });

  it("describes one paid call as numbered steps, and says no call writes the evidence file", () => {
    const steps = [...subsection(README, "One paid call").matchAll(/^(\d+)\. \*\*([^*]+)\.\*\*/gm)];
    expect(steps.map((m) => Number(m[1]))).to.deep.equal([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    expect(steps.map((m) => m[2])).to.deep.equal(["Fund", "Authorise", "Price", "Ask", "Sign", "Retry", "Check", "Run", "Settle", "Leave"]);
    expect(subsection(README, "One paid call")).to.contain("A call writes nothing to the evidence file.");
    // The agent wallet, in two parts, follows the steps and comes before the architecture, in under eight lines, from facts the code holds.
    const wallet = subsection(README, "The agent wallet, in two parts");
    expect(README.indexOf("### One paid call")).to.be.lessThan(README.indexOf("### The agent wallet, in two parts"));
    expect(README.indexOf("### The agent wallet, in two parts")).to.be.lessThan(README.indexOf("\n## Architecture"));
    expect(wallet.split("\n").filter((l) => l.trim() !== "").length).to.be.lessThan(8);
    for (const needle of ["`balance`", "`deposit_instructions`", "`price_check`", "`pay_history`", "`budget_status`", "It cannot sign.", "`sluice-intent`", "the budget, the cap per call, the expiry and the tool list that the owner set", "MCP-compatible wallet in the idea statement"]) expect(wallet, needle).to.contain(needle);
    for (const tool of ["balance", "deposit_instructions", "price_check", "pay_history", "budget_status"]) expect(read("packages/wallet-mcp/src/server.ts"), tool).to.contain(`"${tool}",`);
    for (const file of ["packages/proxy/src/proxy.ts", "packages/wallet-mcp/src/server.ts"]) expect(read(file), file).to.contain("the owner's own address");
    expect(wallet).to.contain("Both refuse to start with the owner's own address as the key.");
  });

  it("has a layer table whose every location exists", () => {
    const body = section(README, "Architecture");
    expect(body).to.contain("| Layer | Responsibility | Location |");
    for (const layer of ["Contracts", "SDK", "Facilitator", "Relayer", "Proxy", "Wallet MCP", "Web app", "Example tools"]) expect(body, layer).to.match(new RegExp(`^\\| ${layer} \\|`, "m"));
    const paths = [...body.matchAll(/`([^`]+)`/g)].map((m) => m[1] as string).filter((p) => p.includes("/"));
    expect(paths.length).to.be.at.least(8);
    for (const path of paths) expect(existsSync(join(root, path)), path).to.equal(true);
  });

  it("says how the scheme relates to x402 in one sentence of the architecture, and nowhere else", () => {
    expect(section(README, "Architecture")).to.contain("is not an official x402 scheme");
    expect(README.split("\n").filter((l) => /x402/i.test(l))).to.have.length(1);
  });

  it("names no other project, and copies no comparison from the documents", () => {
    expect(README).to.not.match(/PayEndpoint|Meter402|Turnpike|Semilla|Leash|AgentPay|x402-mcp|Cloudflare|Coinbase|SpendGrid|Qantara|Fluenci|OctopusWork|RemitChain|VeridiChain|Nevermined|SettleGrid|Smithery|Apify/i);
    expect(README).to.not.match(/How Sluice differs|Other work/);
  });

  it("lists the core components with where each is", () => {
    const body = section(README, "Core components");
    expect(body).to.contain("| Component | What it does | Where |");
    for (const name of ["PaymentRouter", "AgentVault", "paidTool", "Facilitator API", "Payment proxy", "Wallet MCP", "Example tools", "Evidence tools"]) expect(body, name).to.contain(name);
    const wallet = read("packages/wallet-mcp/src/server.ts");
    for (const tool of ["balance", "deposit_instructions", "price_check", "pay_history", "budget_status"]) {
      expect(body, tool).to.contain(`\`${tool}\``);
      expect(wallet, tool).to.contain(`"${tool}",`);
    }
  });

  it("says what the services do and never do, and what the owner can and cannot do", () => {
    const body = section(README, "What the server does, and what it never does");
    expect(body).to.contain("| It does | It never does |");
    expect((body.match(/^\| Can \|/gm) ?? []).length).to.equal(2);
    expect((body.match(/^\| Cannot \|/gm) ?? []).length).to.equal(4);
    for (const word of ["No proxy", "no pause", "`delegatecall`", "`selfdestruct`", "2%", "No open allowance", "Leave any time", "No daily cap per agent key", "SECURITY.md"]) expect(body, word).to.contain(word);
  });

  it("says what QIE provides, with the addresses the evidence file and the explorer's record hold", () => {
    const body = section(README, "What QIE provides");
    for (const word of ["QUSDC", "QIE ID", "QIE Wallet", "Relayers", "6 decimals", "<https://mainnet.qie.digital>", "rpc1mainnet.qie.digital", "Chain 1990"]) expect(body, word).to.contain(word);
    expect(body).to.contain("0x3F43DA82eC9A4f5285F10FaF1F26EcA7319E5DA5");
    const deployed = evidenceRows.find((r) => r.network === "mainnet" && r.event === "Deployed")!;
    expect(body).to.contain(deployed.contract).and.to.contain(`block ${deployed.block}`);
    expect(body).to.contain((JSON.parse(read(VAULT_RECORD_PATH)) as { vault: string }).vault);
    // Below the table, a link to each address on the explorer, in the explorer's own address form (the web app's form).
    const vault = (JSON.parse(read(VAULT_RECORD_PATH)) as { vault: string }).vault;
    const explorer = body.split("\n").find((l) => l.startsWith("Explorer pages: "))!;
    for (const [name, address] of [["PaymentRouter", deployed.contract], ["AgentVault", vault], ["QUSDC", "0x3F43DA82eC9A4f5285F10FaF1F26EcA7319E5DA5"]] as const) {
      expect(explorer, name).to.contain(`[${name}](https://mainnet.qie.digital/address/${address})`);
    }
    expect(body.indexOf("| QIE Wallet |")).to.be.lessThan(body.indexOf("Explorer pages: "));
  });

  it("puts the QUSDC burn power and the missing outside review in the known limits, each with both places to read more", () => {
    const rows = section(README, "Known limits").split("\n").filter((l) => /^\| (QUSDC admin burn power|No outside security review) \|/.test(l));
    expect(rows).to.have.length(2);
    for (const row of rows) expect(row).to.contain("(SECURITY.md").and.to.contain("(https://sluice-psi.vercel.app/security)");
    // The burn power is stated in full, as it was in the safety table, and it is not in the safety section any more: it is said once.
    expect(rows.find((l) => l.startsWith("| QUSDC admin burn power |")) ?? "").to.contain("QUSDC's admin can give itself the right to burn any holder's QUSDC, the router's included. Keep balances small.");
    expect(section(README, "Safety and tests")).to.not.contain("QUSDC admin burn power");
    const security = read("SECURITY.md");
    for (const needle of ["0xdC20F1fee9e03184ddabcCe96F01E3c570E43D45", "0xe1acec6312eb701D4A14De700CCec8DeE17a8D28", "No outside security review has been done.", "burn(address,uint256)", "/security"]) expect(security, needle).to.contain(needle);
    // The demo video is in the header, and the issue form the repository has is named as the way to report what did not work.
    expect(security).to.contain("- A walkthrough of the product: [demo video](https://www.youtube.com/watch?v=zvELVn8rNxU).");
    expect(security).to.contain("**Reporting a fault:** the repository has an issue form, [I tried Sluice](.github/ISSUE_TEMPLATE/i-tried-sluice.yml), for what did not work. Its reports are public, as the form says.");
    expect(read(".github/ISSUE_TEMPLATE/i-tried-sluice.yml")).to.contain("name: I tried Sluice").and.to.contain("to be public in this repository's issues");
    expect(security.split("## Report a fault")[1]).to.contain("Open an issue in the repository.");
  });

  it("gives every latest result in the results table, none left open", () => {
    const rows = section(README, "Safety and tests").split("\n").filter((l) => /^\| (`pnpm [\w:]+`|Router)/.test(l));
    expect(rows.length).to.be.at.least(7);
    for (const row of rows) expect(row).to.not.match(/\{\{|TBD|TODO/);
    for (const command of ["pnpm test", "pnpm test:fork", "pnpm web:e2e", "pnpm evidence:check"]) expect(rows.some((r) => r.startsWith(`| \`${command}\``)), command).to.equal(true);
  });

  it("keeps SECURITY.md's caps equal to the ones the web app shows, which another test holds to the code", () => {
    const security = read("SECURITY.md");
    for (const [what, usual, ceiling] of FACILITATOR_LIMITS) expect(security, what).to.contain(`| ${what} | ${usual} | ${ceiling} |`);
  });

  it("closes with the submission notes, the libraries, how it was made and the licence", () => {
    const body = section(README, "Built at QIE Hackathon 3.0");
    const disclosure = "Claude Code (Anthropic) wrote and tested the code with the founder.";
    expect(body).to.contain(disclosure);
    expect(README.split("Claude Code (Anthropic)").length - 1).to.equal(1);
    for (const needle of ["docs/FOUNDER-LOG.md", "AI and Autonomous Agents", "Nothing was copied or imported from another project", "Libraries and tools", "docs/PRIOR-WORK.md"]) expect(body, needle).to.contain(needle);
    expect(body.indexOf("### License")).to.be.greaterThan(body.indexOf(disclosure));
  });

  it("names library versions that match the package.json files, and every library the programs ship with", () => {
    const body = section(README, "Built at QIE Hackathon 3.0");
    const all: Record<string, string> = {};
    const shipped = new Set<string>();
    for (const dir of ["", "apps/web", "packages/sdk", "packages/facilitator", "packages/proxy", "packages/wallet-mcp", "examples/paid-tools"]) {
      const pkg = JSON.parse(read(dir ? `${dir}/package.json` : "package.json")) as { dependencies?: Record<string, string>; devDependencies?: Record<string, string> };
      for (const [name, version] of Object.entries({ ...pkg.devDependencies, ...pkg.dependencies })) if (!version.startsWith("workspace:")) all[name] ??= version;
      for (const [name, version] of Object.entries(pkg.dependencies ?? {})) if (!version.startsWith("workspace:")) shipped.add(name);
    }
    const shown: Record<string, string> = { Hardhat: "hardhat", TypeScript: "typescript", "Next.js": "next", React: "react", ESLint: "eslint" };
    const rows = [...body.matchAll(/^\| ([^|]+?) \| (\d+\.\d+\.\d+) \|/gm)].map((m) => [shown[m[1] as string] ?? (m[1] as string), m[2] as string] as const);
    expect(rows.length).to.be.greaterThan(25);
    for (const [name, version] of rows) expect(version, name).to.equal(all[name]);
    for (const name of shipped) expect(rows.map((r) => r[0]), `${name} is not named`).to.include(name);
  });
});

describe("Docs: the diagrams", () => {
  const diagrams = [...README.matchAll(/```mermaid\n([\s\S]*?)```/g)].map((m) => m[1] as string);
  const kind = (diagram: string) => diagram.split("\n").find((l) => !l.startsWith("%%"))!;

  it("has four: the parts, one paid call, what you hold and the prepaid balance", () => {
    expect(diagrams.map(kind)).to.deep.equal(["flowchart TB", "sequenceDiagram", "flowchart TB", "flowchart LR"]);
    for (const diagram of diagrams) expect(diagram.split("\n")[0]).to.match(/^%%\{init: \{"theme": "base", .*\}\}%%$/);
  });

  it("is drawn in the palette's colours", () => {
    const tokens = read("apps/web/src/design/tokens.css").toUpperCase();
    for (const diagram of diagrams) for (const [hex] of diagram.matchAll(/#[0-9A-Fa-f]{6}\b/g)) expect(tokens, hex).to.contain(hex.toUpperCase());
  });

  it("is well formed: quotes and brackets balance on every line, and no tabs", () => {
    for (const diagram of diagrams) {
      expect(diagram).to.not.contain("\t");
      for (const line of diagram.split("\n")) {
        expect((line.match(/"/g) ?? []).length % 2, `quotes in: ${line}`).to.equal(0);
        for (const [open, close] of [["[", "]"], ["(", ")"], ["{", "}"]] as const) {
          expect((line.match(new RegExp(`\\${open}`, "g")) ?? []).length, `${open}${close} in: ${line}`).to.equal(
            (line.match(new RegExp(`\\${close}`, "g")) ?? []).length,
          );
        }
      }
    }
  });

  it("shows the parts the code has, where keys are, and the steps of a call and of the balance", () => {
    const [parts, call, held, balance] = diagrams as [string, string, string, string];
    for (const word of ["Payment proxy", "Wallet MCP", "Facilitator", "Relayer", "PaymentRouter", "AgentVault", "QUSDC", "Upstash", "Evidence file", "chain 1990", "KEY: agent session key", "keeps no key, cannot sign", "no key"]) expect(parts, word).to.contain(word);
    for (const word of ["payment required", "sluice-intent", "EIP-712", "verify", "settle", "hold", "capture", "batchSettle", "consume", "Settled", "write a row only if the chain shows the claim"]) expect(call, word).to.contain(word);
    // The wallet tools cannot sign: the proxy signs, and sends the call again.
    expect(call).to.contain("P->>P: sign a sluice-intent").and.to.contain("P->>S: the same call, with the signed payment");
    for (const word of ["You hold", "Server stores", "Server never", "relays", "kill switch", "KEY"]) expect(held, word).to.contain(word);
    for (const word of ["deposit", "refund", "withdraw", "any time", "relayer"]) expect(balance, word).to.contain(word);
  });
});

describe("Docs: the status table and the evidence agree", () => {
  const rows = parseStatusTable(README);

  it("has a status table", () => {
    expect(rows).to.not.equal(undefined);
    expect(rows!.length).to.be.greaterThan(8);
  });

  it("passes the rules: exact words, Live only with a verified mainnet row, files that exist", () => {
    expect(checkStatusTable(rows!, evidenceRows, (path) => existsSync(join(root, path)))).to.deep.equal([]);
  });

  it("marks nothing Live while docs/EVIDENCE.md has no mainnet row", () => {
    const live = rows!.filter((r) => r.status === "Live");
    if (mainnetRows === 0) expect(live).to.deep.equal([]);
    expect(rows!.some((r) => r.status === "Tested on a fork")).to.equal(true);
    expect(rows!.some((r) => r.status === "Not yet live")).to.equal(true);
  });

  it("states the verified row counts, and they match docs/EVIDENCE.md", () => {
    const line = /Verified rows in docs\/EVIDENCE\.md: mainnet (\d+)\./.exec(subsection(README, "What the mainnet rows show"));
    expect(line, "the section has the count line").to.not.equal(null);
    expect(Number(line![1])).to.equal(mainnetRows);
    // The testnet is named in the counts once it has a row.
    expect(testnetRows).to.equal(0);
    const table = rows!.filter((r) => r.surface.startsWith("Mainnet evidence: "));
    expect(table).to.have.length(1);
    expect(table[0]!.surface).to.match(new RegExp(`^Mainnet evidence: ${mainnetRows} verified rows`));

    // "What is proven" comes straight after the box for judges and gives the file's own numbers: its rows, its transactions, the tools
    // that settled, the two payments it names with their transactions, and the router's source. Four to six points, then the pointer to the limits.
    const headings = README.split("\n").filter((l) => /^## /.test(l)).map((l) => l.slice(3));
    expect(headings.indexOf("What is proven")).to.equal(headings.indexOf("For judges") + 1);
    const proven = section(README, "What is proven");
    const mainnet = evidenceRows.filter((r) => r.network === "mainnet");
    const distinct = new Set(mainnet.map((r) => r.hash.toLowerCase())).size;
    expect(proven).to.contain(`**${mainnetRows} verified mainnet rows, on ${distinct} transactions.**`);
    expect(proven).to.contain(`on 2026-12-02: ${mainnetRows} rows, ${mainnetRows} passed.`);
    expect(proven.split("\n").filter((l) => l.startsWith("- ")).length).to.be.within(4, 6);
    const settledTools = new Set(mainnet.filter((r) => (r.claim ?? "").startsWith("paid-call-settlement")).map((r) => /\(tool ([a-z_]+)\)/.exec(r.claim ?? "")?.[1]));
    expect([...settledTools].sort()).to.deep.equal(["contract_lookup", "dex_quote", "token_risk_check"]);
    for (const tool of settledTools) expect(proven, `${tool} settled`).to.contain(`\`${tool}\``);
    for (const claim of ["deposit", "settle-batch", "withdraw", "refund", "relayed-start", "verify-link"]) expect(mainnet.some((r) => (r.claim ?? "").startsWith(claim)), `the file has a ${claim} row`).to.equal(true);
    for (const hash of [HOSTED, ...webPaymentRows.map((r) => r.hash)]) {
      expect(mainnet.some((r) => r.hash.toLowerCase() === hash.toLowerCase()), `${hash} is a row`).to.equal(true);
      expect(proven, hash).to.contain(`https://mainnet.qie.digital/tx/${hash}`);
    }
    expect(proven).to.contain("2026-11-30").and.to.contain("2026-12-02").and.to.contain("[Known limits](#known-limits)");
    // The fork rows of the status table are grouped, and every fork test file the table named before is still named by a row.
    const forkRows = rows!.filter((r) => r.status === "Tested on a fork");
    expect(forkRows.length).to.be.within(3, 6);
    for (const file of ["qusdc", "mcp", "tools", "live", "web"]) expect(forkRows.some((r) => r.evidence.includes(`test/fork/${file}.fork.test.ts`)), file).to.equal(true);
  });

  it("says beside the counts how many rows are the project's own, and which list says so, as the two files have it", () => {
    const list = parseFounderList(JSON.parse(read("docs/founder-wallets.json")));
    const own = ownRowCount(evidenceRows, "mainnet", founderAddresses(list));
    const body = subsection(README, "What the mainnet rows show");
    const said = /Of the mainnet rows, (\d+) (?:is|are) about wallets on that list/.exec(body);
    expect(Number(said?.[1]), "the count of the project's own rows").to.equal(own);
    expect(body).to.contain(`The list is at version ${list.version} and holds ${list.wallets.length} wallets`);
    expect(body).to.not.contain("The list is empty");
    // The note on the counts gives the file's own number of paid-call rows and the summary's number of events, as the paragraph above it
    // does, and names the events with no row. The line under the call of 2026-11-30 names its source.
    const paidRows = evidenceRows.filter((r) => r.network === "mainnet" && (r.claim ?? "").startsWith("paid-call-settlement")).length;
    const events = /found (\d+) settlement events/.exec(body)![1];
    const note = body.split("\n").find((l) => l.startsWith("**Note on the counts.**"))!;
    expect(note).to.contain(`The summary found ${events} settlement events and the file holds ${paidRows} \`paid-call-settlement\` rows`);
    expect(note).to.contain("12119315").and.to.contain("12119319").and.to.contain("2026-11-23");
    expect(body.indexOf("`pnpm evidence:summary`, run on")).to.be.lessThan(body.indexOf("**Note on the counts.**"));
    const source = body.split("\n").find((l) => l.startsWith("The explorer's page for [that transaction]("))!;
    expect(source).to.contain("(https://mainnet.qie.digital/tx/0x084cb6fc8ae736edaca183bdbaa1917335e4de63b0d67ab5950229efb83b6873)").and.to.contain("block 12282250").and.to.contain("The file records the settlement, not which server handled it.");
    expect(body.indexOf("**The call of 2026-11-30**")).to.be.lessThan(body.indexOf("The explorer's page for [that transaction]("));
    // The row of the status table says whose the rows are too: all of them, only while that is so.
    const row = rows!.find((r) => r.surface.startsWith("Mainnet evidence: "))!;
    const all = own === mainnetRows && own > 0;
    expect(/all from the project's own wallets/.test(row.surface)).to.equal(all);
    // Wherever the README lists the recorded rows, it says whose they are.
    const places = README.split(/\r?\n/).filter((l) => /rows? for the deployment, the router's source|rows are for the deployment, the router's source/.test(l));
    expect(places.length).to.be.at.least(1);
    for (const line of places) {
      if (all) expect(line).to.match(/all (of those rows are )?about the project's own wallets/i);
      else expect(line).to.not.match(/all (of those rows are )?about the project's own wallets/i);
    }
  });

  it("keeps every limit together in Known limits, one line each, and the status section to what is Live and what is tested on a fork", () => {
    const status = section(README, "Current status");
    // The two words are defined in one plain line, and none of the old limit table is left in the status section.
    expect(status).to.contain("Live: has a verified mainnet transaction. Tested on a fork: covered by tests against a copy of QIE mainnet.");
    expect(status).to.not.contain("and nothing more").and.to.not.contain("| Limit | Today |");
    // Known limits is near the end: after the layout, before the roadmap.
    const headings = README.split("\n").filter((l) => /^## /.test(l)).map((l) => l.slice(3));
    expect(headings.indexOf("Known limits")).to.equal(headings.indexOf("Repository layout") + 1);
    expect(headings.indexOf("Roadmap")).to.equal(headings.indexOf("Known limits") + 1);
    const body = section(README, "Known limits");
    const rows = body.split("\n").filter((l) => l.startsWith("| ") && !l.startsWith("| Limit |") && !l.startsWith("| ---"));
    const cells = rows.map((l) => l.replace(/^\| /, "").replace(/ \|$/, "").split(" | "));
    expect(cells.map((c) => c[0])).to.deep.equal([
      "No outside users yet", "Real MCP clients", "A real wallet signing in the web app", "No outside security review", "QUSDC admin burn power",
      "Free-plan hosting", "Relayer balance", "Two settlement events without rows", "No testnet deployment", "Node and Hardhat",
    ]);
    // One line each: a limit, what it means, and where to read more (a link).
    for (const c of cells) {
      expect(c, c[0]).to.have.length(3);
      expect(c[2], `${c[0]} says where to read more`).to.match(/\]\(/);
    }
    const row = (name: string): string => rows.find((l) => l.startsWith(`| ${name} |`)) ?? "";
    const founders = founderAddresses(parseFounderList(JSON.parse(read("docs/founder-wallets.json"))));
    // No outside users: true while no paid-call row is from a wallet that is not on the founder list, and it says so with the summary's figures.
    const outsidePaid = evidenceRows.filter((r) => r.network === "mainnet" && (r.claim ?? "").startsWith("paid-call-settlement") && !founders.has(r.who.toLowerCase()));
    expect(outsidePaid, "this limit is true only while no paid call is from outside the list").to.have.length(0);
    expect(row("No outside users yet")).to.contain("0 outside paid calls, 0 outside payers and 0 outside builders");
    expect(row("Real MCP clients")).to.contain("have not been run in either");
    // The real wallet in the web app: tried once, and the row says exactly what was done and no more. Each thing it says is in the evidence file.
    const limit = row("A real wallet signing in the web app");
    expect(limit).to.contain("Tried once: one wallet, one tool (`token_risk_check`), 0.01 QUSDC, the founder's own spare wallet, 2026-12-02. Browser tests use a stand-in wallet on a local chain.");
    expect(limit).to.not.contain("Not tried");
    expect(webPaymentRows.map((r) => r.claim)).to.have.members(["deposit", "paid-call-settlement (tool token_risk_check)", "settle-batch"]);
    expect(new Set(webPaymentRows.map((r) => r.who.toLowerCase())).size, "one wallet").to.equal(1);
    expect(new Set(webPaymentRows.map((r) => r.amount)), "0.01 QUSDC").to.deep.equal(new Set(["0.010000"]));
    expect(founders.has(webPaymentRows[0]!.who.toLowerCase()), "the wallet is on the founder list").to.equal(true);
    for (const kind of ["deposit", "paid-call-settlement", "settle-batch"]) expect(status, kind).to.contain(`\`${kind}\``);
    // The same wallet in the other two places that say it, with nothing more claimed.
    expect(section(README, "Roadmap")).to.contain("| Sign in the web app with a real wallet | Done once: one wallet, one tool (`token_risk_check`), 0.01 QUSDC, the founder's own spare wallet, 2026-12-02 ([rows](docs/EVIDENCE.md)).");
    expect(section(README, "Try it in 2 minutes")).to.contain("One real wallet has been tried with these pages, the founder's own spare wallet, for one 0.01 QUSDC `token_risk_check` payment on 2026-12-02");
    // The outside review and the burn power are said in full, once, and the limits keep their plain statements.
    expect(row("No outside security review")).to.contain("Nobody outside the project has reviewed the contracts or services. They cannot be changed.");
    expect(row("QUSDC admin burn power")).to.contain("QUSDC's admin can give itself the right to burn any holder's QUSDC, the router's included. Keep balances small.").and.to.contain("(SECURITY.md#known-risks)");
    // Hosting: the capacity in one line, and the relayer's balance read live and not as a number of one day.
    expect(row("Free-plan hosting")).to.contain("about 50 to 160 paid calls a day").and.to.contain("not measured on the platform");
    expect(row("Relayer balance")).to.contain("(https://sluice-psi.vercel.app/status)").and.to.not.match(/\d\.\d{3} QIE/);
    // The two events with no row, with the figures the evidence section gives.
    const evidenceText = subsection(README, "What the mainnet rows show");
    const events = /found (\d+) settlement events/.exec(evidenceText)![1];
    const paidRows = evidenceRows.filter((r) => r.network === "mainnet" && (r.claim ?? "").startsWith("paid-call-settlement")).length;
    expect(row("Two settlement events without rows")).to.contain(`${events} settlement events`).and.to.contain(`${paidRows} \`paid-call-settlement\` rows`).and.to.contain("12119315").and.to.contain("12119319");
    expect(testnetRows, "no testnet row").to.equal(0);
    expect(row("No testnet deployment")).to.contain("has no testnet row");
    expect(row("Node and Hardhat")).to.contain("Hardhat 2.17 prints a warning on the newest Node versions.");
    // The detail moved whole into docs/OPERATIONS.md, with its dates, and is not left in the README.
    const ops = read("docs/OPERATIONS.md");
    for (const moved of [
      "Current limits: Vercel's Hobby plan, Upstash's free plan and a relayer with a daily cap.** Hobby is for non-commercial use. Together they allow about 50 to 160 paid calls a day.",
      "On 2026-12-01 the relayer held 0.099 QIE, under its low-balance mark of 0.1.",
      "On 2026-12-01 at 09:12 UTC it reported 22 passed, 0 failed and 2 warnings, both about the low relayer balance.",
      "Hardhat 2.17 prints a warning on the newest Node versions.",
      "the addresses held no testnet QIE",
    ]) expect(ops, moved).to.contain(moved);
    for (const left of ["Hobby", "0.099 QIE", "both about the low relayer balance", "Rehearse on the QIE testnet"]) expect(README, left).to.not.contain(left);
  });

  it("says in the evidence file that a row of a listed wallet shows no use by anyone else", () => {
    const page = read("docs/EVIDENCE.md");
    expect(page).to.contain("A row shows that a transaction happened. It does not show that anyone outside the project used Sluice");
    expect(page).to.contain("[founder list](founder-wallets.json)");
  });

  it("keeps the evidence file's table of claims in one piece, with a row for every claim the recorder knows", () => {
    // A paragraph put between its rows ends the table there: the rows after it then show as text with bars in it, on the page too.
    const claims = read("docs/EVIDENCE.md").replace(/\r\n/g, "\n").split(/^## Claims$/m)[1]!.split(/^## /m)[0]!;
    const tables = claims.split("\n\n").filter((block) => block.trimStart().startsWith("|"));
    expect(tables, "one table").to.have.length(1);
    const named = [...tables[0]!.matchAll(/^\| `([a-z-]+)` \|/gm)].map((m) => m[1] as string);
    expect([...named].sort()).to.deep.equal([...CLAIM_TYPES].sort());
    expect(claims.split("\n").filter((l) => l.startsWith("|")), "no line of a table outside it").to.have.length(named.length + 2);
  });

  it("says in evidence-related documents nothing that takes the list for empty", () => {
    for (const file of ["README.md", ...safeReaddir(join(root, "docs")).filter((f) => f.endsWith(".md")).map((f) => `docs/${f}`)]) {
      expect(read(file), file).to.not.match(/founder list (version 1 )?\(0 wallets\)|list (is|being) empty|which is empty until you add them/i);
    }
  });

  it("gives the command that re-checks the rows, and says the checks it quotes are read-only", () => {
    expect(section(README, "Safety and tests")).to.contain("pnpm evidence:check");
    expect(section(README, "Current status")).to.match(/read-only/);
  });

  describe("controls: the rules reject what they should", () => {
    const evidence = (network: "mainnet" | "testnet", event: string): EvidenceRow => ({
      network, date: "2026-12-01T10:00:00Z", event, hash: `0x${"ab".repeat(32)}`, block: "1",
      contract: `0x${"11".repeat(20)}`, amount: "1.000000", who: `0x${"22".repeat(20)}`,
    });
    const row = (status: string, evidence_: string, surface = "x"): StatusRow => ({ surface, status, evidence: evidence_, line: 1 });
    const none = () => false;
    const yes = () => true;

    it("rejects Live with no evidence named", () => {
      expect(checkStatusTable([row("Live", "—")], [], yes)[0]).to.match(/Live needs evidence events/);
    });
    it("rejects Live when the only matching row is on testnet", () => {
      expect(checkStatusTable([row("Live", "docs/EVIDENCE.md: Deposited")], [evidence("testnet", "Deposited")], yes)[0]).to.match(
        /no verified mainnet Deposited row/,
      );
    });
    it("rejects Live when a named event has no mainnet row, even if another has", () => {
      const problems = checkStatusTable([row("Live", "Deposited, Settled")], [evidence("mainnet", "Deposited")], yes);
      expect(problems).to.have.length(1);
      expect(problems[0]).to.match(/mainnet Settled row/);
    });
    it("accepts Live when every named event has a mainnet row", () => {
      const rows_ = [evidence("mainnet", "Deposited"), evidence("mainnet", "Settled")];
      expect(checkStatusTable([row("Live", "`Deposited`, `Settled`")], rows_, yes)).to.deep.equal([]);
    });
    const claimed = (network: "mainnet" | "testnet", claim: string): EvidenceRow => ({ ...evidence(network, "Settled"), claim });
    it("accepts Live when every claim type it names has a mainnet row, whatever the recorder added in brackets", () => {
      const rows_ = [claimed("mainnet", "settle-batch"), claimed("mainnet", "paid-call-settlement (tool dex_quote)")];
      expect(checkStatusTable([row("Live", "`docs/EVIDENCE.md`: `settle-batch`, `paid-call-settlement`")], rows_, none)).to.deep.equal([]);
    });
    it("rejects Live on a claim that only a testnet row or no row shows, and Live that names a file alone", () => {
      expect(checkStatusTable([row("Live", "`docs/EVIDENCE.md`")], [claimed("mainnet", "deposit")], yes)[0]).to.match(/needs evidence events or claim types/);
      for (const rows_ of [[], [claimed("testnet", "withdraw")], [claimed("mainnet", "deposit")]]) {
        const problems = checkStatusTable([row("Live", "`withdraw`")], rows_, yes);
        expect(problems).to.have.length(1);
        expect(problems[0]).to.match(/no verified mainnet row with the claim withdraw/);
      }
    });
    it("marks Live exactly the rows of the README's table that the evidence file bears out", () => {
      expect(rows!.filter((r) => r.status === "Live").map((r) => r.surface.replace(/^Mainnet evidence:.*/, "Mainnet evidence").replace(/^(Web app: a real payment signed by your own wallet):.*/, "$1"))).to.deep.equal([
        "Mainnet evidence",
        "PaymentRouter: deposit, settle, batch settle, withdraw, refund",
        "Start with QUSDC and no QIE",
        "Web app: a real payment signed by your own wallet",
      ]);
    });
    it("rejects a status that is not one of the three words", () => {
      for (const word of ["live", "Shipped", "In progress", "Deployed", "Coming soon", ""]) {
        expect(checkStatusTable([row(word, "—")], [], yes)[0], word).to.match(/status must be one of/);
      }
      expect(STATUSES).to.deep.equal(["Live", "Tested on a fork", "Not yet live"]);
    });
    it("rejects Not yet live with evidence, and a fork status pointing at nothing", () => {
      expect(checkStatusTable([row("Not yet live", "test/x.ts")], [], yes)[0]).to.match(/must have — as its evidence/);
      expect(checkStatusTable([row("Tested on a fork", "`test/missing.ts`")], [], none)[0]).to.match(/must point at a file that exists/);
      expect(checkStatusTable([row("Tested on a fork", "")], [], yes)[0]).to.match(/must point at a file that exists/);
    });
  });
});

describe("Docs: claims nobody can back up are not made", () => {
  // docs/PREBUILD-VERIFICATION.md is a dated record of checks that quotes other parties' claims word for word ("best", "audited" and
  // the like appear inside quotations of what vendors say). It is kept as supplied, so it is not scanned for Sluice's own claims.
  const EXEMPT = new Set(["docs/PREBUILD-VERIFICATION.md"]);
  const files = [
    "README.md",
    "SECURITY.md",
    "DECISIONS.md",
    ...safeReaddir(join(root, "docs")).filter((f) => f.endsWith(".md")).map((f) => `docs/${f}`),
    "design/PALETTE.md",
    ...["packages/sdk", "packages/facilitator", "packages/proxy", "packages/wallet-mcp", "examples/paid-tools"].map((d) => `${d}/README.md`),
  ].filter((f) => !EXEMPT.has(f));

  it("exempts exactly one file, and says which", () => {
    expect([...EXEMPT]).to.deep.equal(["docs/PREBUILD-VERIFICATION.md"]);
  });

  for (const file of files) {
    it(`${file} has no banned claim and no deployment claim without a mainnet row`, () => {
      expect(scanClaims(file, read(file), mainnetRows, vaultShown)).to.deep.equal([]);
    });
  }

  describe("controls: the scanner catches what it should and leaves honest text alone", () => {
    const flagged = (text: string, rows = 0) => scanClaims("x.md", text, rows).map((f) => f.rule);
    const bad: string[] = [
      "The first payment network on QIE.",
      "This is the only way to pay an agent.",
      "A unique design.",
      "A world's first.",
      "It earns yield for depositors.",
      "Up to 12% APY.",
      "Pays interest on balances.",
      "Fully compliant with the rules.",
      "Regulated and licensed.",
      "KYC and AML are handled.",
      "Audited by a leading firm.",
      "Funds are guaranteed.",
      "A risk-free way to pay.",
      "A trustless router.",
      "Battle-tested and production-ready.",
      "The best option on QIE.",
    ];
    for (const text of bad) it(`flags: ${text}`, () => expect(flagged(text, 1).length, text).to.be.greaterThan(0));

    it("flags a deployment claim while there is no mainnet row, and allows it once there is one", () => {
      for (const text of ["Sluice is live on QIE mainnet.", "The router is deployed to QIE mainnet.", "It is now live.", "Running on mainnet in production."]) {
        expect(flagged(text, 0), text).to.include("no deployment claim without a mainnet evidence row");
        expect(flagged(text, 1), `${text} with a row`).to.not.include("no deployment claim without a mainnet evidence row");
      }
    });

    it("flags a claim that the vault is verified on the explorer whatever the evidence file holds, and leaves a denial of it alone", () => {
      for (const text of ["The vault is verified on the explorer.", "Both contracts are verified.", "Verified source for PaymentRouter and AgentVault.", "Verify the router's and the vault's source."]) {
        for (const rows of [0, 3]) expect(flagged(text, rows), `${text} with ${rows} rows`).to.include("no claim that the vault is verified on the explorer");
      }
      for (const text of ["The vault is not verified on the explorer.", "Nothing is submitted for the vault.", "The explorer shows verified source for the router."]) {
        expect(flagged(text, 3), text).to.not.include("no claim that the vault is verified on the explorer");
      }
      // With the explorer's answer on file, the claim has to be the explorer's; the file's rows still play no part.
      const withRecord = (text: string, rows: number) => scanClaims("x.md", text, rows, true).map((f) => f.rule);
      for (const rows of [0, 3]) {
        expect(withRecord("The vault is verified.", rows)).to.deep.equal(["a claim that the vault is verified must say that the explorer shows it"]);
        expect(withRecord("QIE's explorer showed verified source for the vault.", rows)).to.deep.equal([]);
      }
    });

    it("leaves honest sentences alone", () => {
      const fine = [
        "Nothing is live yet.",
        "It has not been deployed to any QIE network.",
        "No outside security review has been done.",
        "A surface is marked Live only when the evidence file holds a verified mainnet row.",
        "| Deposit, first for this payer | 112,937 | 0.00012705 | $0.00002088 |",
        "The owner can change the fee and the fee recipient, and nothing else.",
        "```bash\nyield interest APY\n```",
      ];
      for (const text of fine) expect(scanClaims("x.md", text, 0), text).to.deep.equal([]);
    });

    it("keeps its rule list non-empty and every rule named", () => {
      expect(BANNED.length).to.be.greaterThan(8);
      for (const rule of BANNED) expect(rule.rule.length).to.be.greaterThan(5);
    });
  });
});

describe("Docs: commands, variables and layout are real", () => {
  const pkg = JSON.parse(read("package.json")) as { scripts: Record<string, string> };
  const builtin = new Set(["install", "exec", "add", "remove", "dlx", "run"]);

  it("every pnpm command in the README is a script in package.json or a pnpm built-in", () => {
    const commands = [...README.matchAll(/^pnpm ([\w:-]+)/gm)].map((m) => m[1] as string);
    expect(commands.length).to.be.greaterThan(6);
    // The verified run order: two sequences joined with &&, run on a stated day with stated versions, and the pnpm of those versions is the
    // one the repository pins. The first is the sequence of "Try it in 2 minutes". The second is the Quick start's, less `pnpm test`, which
    // failed in a clean copy on a folder that .gitignore leaves out and that docs/LAYOUT.md lists; both files still say so.
    const run = section(README, "Quick start").split("\n").find((l) => l.startsWith("**Verified run order**"));
    expect(run, "the Quick start gives its verified run order").to.not.equal(undefined);
    // The sequences are the backticked runs joined with &&. The line also names `pnpm test` twice, to say why it is left out.
    const sequences = [...run!.matchAll(/`(pnpm [^`]+)`/g)].map((m) => m[1] as string).filter((s) => s.includes(" && "));
    expect(sequences).to.have.length(2);
    expect(sequences[0]).to.equal(section(README, "Try it in 2 minutes").split("\n").find((l) => l.startsWith("pnpm install; "))!.split("; ").join(" && "));
    const quick = commands.slice(commands.indexOf("install", 1), commands.indexOf("install", 1) + 8);
    expect(quick).to.deep.equal(["install", "compile", "build", "typecheck", "lint", "test", "web:build", "web:start"]);
    expect(sequences[1]).to.equal(quick.filter((c) => c !== "test").map((c) => `pnpm ${c}`).join(" && "));
    expect(run).to.contain("which leaves out `pnpm test`").and.to.contain("every path in docs/LAYOUT.md exists").and.to.contain("`design/reference/` is in `.gitignore`");
    expect(read(".gitignore")).to.match(/^design\/reference\/\r?$/m);
    expect(read("docs/LAYOUT.md")).to.contain("  reference/");
    for (const step of sequences.flatMap((s) => s.split(" && "))) expect(builtin.has(step.split(" ")[1]!) || step.split(" ")[1]! in pkg.scripts, step).to.equal(true);
    expect(run).to.match(/run on \d{4}-\d{2}-\d{2} in a clean copy of the repository/).and.to.match(/Node v\d+\.\d+\.\d+/);
    expect(run).to.contain(`pnpm ${(JSON.parse(read("package.json")) as { packageManager: string }).packageManager.replace("pnpm@", "")}`);
    // The second line is the whole Quick start with `pnpm test` in it, run again after the three test fixes (decisions 452 to 454): it comes
    // after the first, names the folder the copy was in, and states the count of the unit tests, which the tests below hold to the real one.
    const lines = section(README, "Quick start").split("\n");
    const again = lines.find((l) => l.startsWith("**Verified run order, again**"));
    expect(again, "the Quick start gives its run order again").to.not.equal(undefined);
    expect(lines.indexOf(again!)).to.be.greaterThan(lines.indexOf(run!));
    const whole = [...again!.matchAll(/`(pnpm [^`]+)`/g)].map((m) => m[1] as string).filter((s) => s.includes(" && "));
    expect(whole).to.deep.equal([quick.map((c) => `pnpm ${c}`).join(" && ")]);
    expect(again).to.match(/run on \d{4}-\d{2}-\d{2} in a clean copy of the repository, in a folder named `claude-test`/).and.to.match(/Node v\d+\.\d+\.\d+/);
    expect(again).to.contain(`pnpm ${(JSON.parse(read("package.json")) as { packageManager: string }).packageManager.replace("pnpm@", "")}`);
    const unitTests = /`pnpm test` runs \*\*(\d+)\*\* tests/.exec(section(README, "Safety and tests"))?.[1];
    expect(again).to.contain(`All ${unitTests} unit tests passed`);
    for (const command of commands) {
      expect(builtin.has(command) || command in pkg.scripts, `pnpm ${command}`).to.equal(true);
    }
    for (const script of ["compile", "typecheck", "test", "test:fork", "gas:report", "evidence:check", "verify"]) {
      expect(pkg.scripts, script).to.have.property(script);
    }
  });

  it("the scripts the guide to going live runs with ts-node exist", () => {
    const run = [...read("docs/GOING-LIVE.md").matchAll(/pnpm exec ts-node (\S+)/g)].map((m) => m[1] as string);
    expect(run.sort()).to.deep.equal(["scripts/live/deploy.ts", "scripts/live/smoke.ts"]);
    for (const file of run) expect(existsSync(join(root, file)), file).to.equal(true);
  });

  describe("environment variables", () => {
    // .env.example holds names and no values, and it is the one env file a test reads. A failure here gives a file's name and a line number,
    // and never what the line says: only the name before the first "=" is kept.
    const declared = read(".env.example")
      .split("\n")
      .flatMap((text, i) => {
        const m = /^([A-Z][A-Z0-9_]*)=/.exec(text);
        return m ? [{ name: m[1] as string, at: `.env.example:${i + 1}`, empty: text.length === m[0].length }] : [];
      });
    const declaredNames = new Set(declared.map((d) => d.name));

    it(".env.example holds names only, never a value", () => {
      expect(declared.length).to.be.greaterThan(10);
      expect(declared.filter((d) => !d.empty).map((d) => d.at), "lines that hold a value").to.deep.equal([]);
      expect(/^\.env$/m.test(read(".gitignore")), ".gitignore ignores .env").to.equal(true);
      expect(/^!\.env\.example$/m.test(read(".gitignore")), ".gitignore keeps .env.example").to.equal(true);
    });

    it("the README table lists exactly the names in .env.example", () => {
      const lines = README.split("\n");
      const from = lines.indexOf("## Environment variables");
      const to = lines.findIndex((l, i) => i > from && l.startsWith("## "));
      const inReadme = lines.flatMap((text, i) => {
        const m = i > from && i < to ? /^\| `([A-Z][A-Z0-9_]*)` \|/.exec(text) : null;
        return m ? [{ name: m[1] as string, at: `README.md:${i + 1}` }] : [];
      });
      const tableNames = new Set(inReadme.map((r) => r.name));
      expect(declared.filter((d) => !tableNames.has(d.name)).map((d) => d.at), "names the README table does not list").to.deep.equal([]);
      expect(inReadme.filter((r) => !declaredNames.has(r.name)).map((r) => r.at), "names .env.example does not declare").to.deep.equal([]);
      expect(inReadme.length, "no name twice in either").to.equal(declared.length);
    });

    it("every variable the code reads is declared in .env.example", () => {
      const files = [
        "hardhat.config.ts",
        ...["src", "scripts", "scripts/live", "scripts/evidence", "scripts/client", "test/helpers", "test/fork", "packages/sdk/src", "packages/facilitator/src", "packages/proxy/src", "packages/wallet-mcp/src", "examples/paid-tools/src", "apps/web/src", "apps/web/src/lib", "apps/web/src/app/evidence"].flatMap((dir) =>
          safeReaddir(join(root, dir)).filter((f) => /\.(ts|tsx)$/.test(f)).map((f) => `${dir}/${f}`),
        ),
      ];
      /** Each name the code reads, with the first place it is read. */
      const used = new Map<string, string>();
      for (const file of files) {
        read(file).split("\n").forEach((line, i) => {
          if (line.trim().startsWith("//")) return;
          for (const rule of [/process\.env\.([A-Z][A-Z0-9_]*)/g, /process\.env\["([A-Z][A-Z0-9_]*)"\]/g, /\b(SLUICE_[A-Z0-9_]+|EVIDENCE_RPC_URL|NEXT_PUBLIC_[A-Z0-9_]+)\b/g]) {
            for (const m of line.matchAll(rule)) if (!used.has(m[1] as string)) used.set(m[1] as string, `${file}:${i + 1}`);
          }
        });
      }
      used.delete("NODE_ENV");
      expect(used.size).to.be.greaterThan(10);
      expect([...used].filter(([name]) => !declaredNames.has(name)).map(([, at]) => at), "places that read a name .env.example does not declare").to.deep.equal([]);
      expect(declared.filter((d) => !used.has(d.name)).map((d) => d.at), "names declared that no code reads").to.deep.equal([]);
    });

    it("no file in the repository assigns a value to SLUICE_KEY, SLUICE_RELAYER_KEY or SLUICE_AGENT_KEY", () => {
      // Secret files are skipped by their names, before anything is opened, so of the env files this reads .env.example alone.
      const walk = (dir: string): string[] =>
        safeReaddir(join(root, dir)).flatMap((name) => {
          if (["node_modules", "artifacts", "cache", "dist", ".git", ".next"].includes(name)) return [];
          const rel = dir ? `${dir}/${name}` : name;
          return statSync(join(root, rel)).isDirectory() ? walk(rel) : [rel];
        });
      const files = walk("").filter((f) => /\.(ts|md|json|example|yaml|sol)$/.test(f));
      expect(files).to.include(".env.example");
      expect(files.filter((f) => /(^|\/)\.env/.test(f)), "the env files read").to.deep.equal([".env.example"]);
      const found: string[] = [];
      for (const file of files) {
        const text = read(file);
        for (const m of text.matchAll(/SLUICE_(RELAYER_|AGENT_)?KEY\s*=\s*['"]?0x[0-9a-fA-F]{8,}/g)) found.push(`${file}:${text.slice(0, m.index).split("\n").length}`);
      }
      expect(found, "lines that assign a key").to.deep.equal([]);
    });
  });

  /** The paths a tree block lists, each indented two spaces under its folder. */
  function listedIn(text: string): Set<string> {
    const block = /```text\n([\s\S]*?)```/.exec(text)![1] as string;
    const listed = new Set<string>();
    const stack: string[] = [];
    for (const line of block.split("\n")) {
      if (!line.trim()) continue;
      const indent = (line.length - line.trimStart().length) / 2;
      const name = line.trim().split(/\s+/)[0] as string;
      stack.length = indent;
      stack[indent] = name;
      listed.add(stack.join(""));
    }
    return listed;
  }

  describe("the README's tree of folders", () => {
    const listed = listedIn(section(README, "Repository layout"));
    const skip = new Set(["node_modules", "artifacts", "cache", "dist", ".git", ".next", ".rehearsal", "generated", "test-results"]);
    const folders = (dir: string) => safeEntries(join(root, dir)).filter((e) => e.isDirectory() && !skip.has(e.name)).map((e) => e.name);

    it("lists paths that exist", () => {
      expect(listed.size).to.be.greaterThan(20);
      for (const path of listed) expect(existsSync(join(root, path)), path).to.equal(true);
    });

    it("names every folder at the top, and every folder under those that hold several", () => {
      for (const name of folders("")) expect(listed.has(`${name}/`), `${name}/ is missing`).to.equal(true);
      for (const parent of ["apps", "packages", "examples", "contracts", "scripts", "test"]) {
        for (const name of folders(parent)) expect(listed.has(`${parent}/${name}/`), `${parent}/${name}/ is missing`).to.equal(true);
      }
    });
  });

  describe("repository layout, file by file", () => {
    const listed = listedIn(read("docs/LAYOUT.md"));

    // A path that .gitignore leaves out is not in a fresh clone, so a clone cannot be asked to have it. The one such path in the layout is
    // design/reference/: a screenshot of another company's website that the project only sampled colours from, and does not publish. Every
    // other path stays strict. Only a whole path in .gitignore excuses a path (a folder ending in "/", or one file), so a pattern with a
    // wildcard excuses nothing, and the check still needs most of the listed paths to be really there.
    const leftOutOfClone = read(".gitignore")
      .split(/\r?\n/)
      .map((line) => line.trim().replace(/^\//, ""))
      .filter((line) => line !== "" && !line.startsWith("#") && !line.startsWith("!") && !/[*?[\]]/.test(line));
    const excused = (path: string) => leftOutOfClone.some((entry) => (entry.endsWith("/") ? path.startsWith(entry) : path === entry));

    it("every path in the layout exists, except one that .gitignore leaves out of a clone", () => {
      expect(listed.size).to.be.greaterThan(40);
      const missing = [...listed].filter((path) => !existsSync(join(root, path)));
      expect(missing.filter((path) => !excused(path)), "paths in docs/LAYOUT.md that are missing and are not in .gitignore").to.deep.equal([]);
      expect(missing.length, "the paths that .gitignore excuses stay few").to.be.at.most(3);
      expect(listed.size - missing.length, "the listed paths that are really there").to.be.greaterThan(40);
    });

    it("every source file in the repository is in the layout", () => {
      // Build output and generated files are git-ignored, so they are not part of the source. The screenshot folders are listed, but their
      // images are not named one by one.
      // The rehearsal's state file and its folder are git-ignored too. Secret files (key files, env files, the deployment record and the
      // local run's folder) are left out by safeReaddir, and none of them is ever listed in a document.
      const ignored = new Set(["node_modules", "artifacts", "cache", "dist", ".git", "evidence-draft.json", "testnet-token.json", "rehearsal-state.json", ".rehearsal", ".next", "generated", "fonts", "test-results", "next-env.d.ts"]);
      const walk = (dir: string): string[] =>
        safeReaddir(join(root, dir)).flatMap((name) => {
          if (ignored.has(name) || name.endsWith(".tsbuildinfo")) return [];
          const rel = dir ? `${dir}/${name}` : name;
          if (dir === "design/screenshots/slice3" || dir === "design/screenshots/slice5" || dir === "docs/ui-review" || dir === "docs/images") return [];
          return statSync(join(root, rel)).isDirectory() ? walk(rel) : [rel];
        });
      for (const file of walk("")) expect(listed.has(file), `${file} is missing from docs/LAYOUT.md`).to.equal(true);
    });
  });
});

describe("Docs: the pictures and links of the README and the pages beside it are there", () => {
  const pages = ["README.md", "SECURITY.md", "docs/PRIOR-WORK.md", "docs/WEB-APP.md", "docs/TESTING.md", "docs/GOING-LIVE.md", "docs/LAYOUT.md"];

  it("every picture the README shows exists, is a PNG of a sensible size, and has words for those who cannot see it", () => {
    const images = [...README.matchAll(/!\[([^\]]*)\]\(([^)\s]+)\)|<img [^>]*alt="([^"]*)"[^>]*src="([^"]+)"/g)].map((m) => ({ alt: (m[1] ?? m[3]) as string, src: (m[2] ?? m[4]) as string }));
    expect(images.map((i) => i.src)).to.deep.equal(["banner", "hero", "video-thumbnail", "demo", "builder", "wallet", "evidence", "status"].map((n) => `docs/images/${n}.png`));
    for (const image of images) {
      expect(image.alt.length, image.src).to.be.greaterThan(10);
      expect(existsSync(join(root, image.src)), image.src).to.equal(true);
      const bytes = readFileSync(join(root, image.src));
      expect(bytes.subarray(1, 4).toString(), image.src).to.equal("PNG");
      expect(bytes.length, image.src).to.be.within(5_000, 1_500_000);
    }
    // The demo video's address is the one given, in the README's links line, its watch line, its thumbnail and its box for judges; the
    // same address is in the pages beside it and the web app's copy; and no page says the video is still to come.
    const video = "https://www.youtube.com/watch?v=zvELVn8rNxU";
    expect(README.split(video).length - 1, "four places in the README").to.equal(4);
    expect([...README.matchAll(/https?:\/\/(?:www\.)?(?:youtube\.com|youtu\.be)[^\s)]*/g)].map((m) => m[0])).to.deep.equal([video, video, video, video]);
    for (const file of ["SECURITY.md", "docs/GOING-LIVE.md", "apps/web/src/content/copy.ts"]) expect(read(file), file).to.contain(video);
    for (const page of [...pages, "docs/EVIDENCE.md", "docs/RISKS.md", "docs/HOSTED-PAID-CALL.md", "apps/web/src/content/copy.ts"]) {
      if (!existsSync(join(root, page))) continue;
      expect(read(page), page).to.not.match(/demo video[^.\n]{0,40}(coming soon|not yet|is missing|to come)/i);
    }
  });

  for (const page of pages) {
    it(`${page}: every relative link points at a file or heading that exists`, () => {
      const text = read(page).replace(/```[\s\S]*?```/g, "");
      const dir = join(root, page, "..");
      for (const m of text.matchAll(/\]\(([^)\s]+)\)/g)) {
        const target = m[1] as string;
        if (/^(https?:|mailto:)/.test(target)) continue;
        const [path, anchor] = target.split("#") as [string, string | undefined];
        const resolved = path === "" ? join(root, page) : join(dir, path);
        expect(existsSync(resolved), `${page}: ${target}`).to.equal(true);
        if (anchor && resolved.endsWith(".md")) {
          const headings = readFileSync(resolved, "utf8").split(/\r?\n/).filter((l) => /^#{1,6} /.test(l)).map((l) => slug(l.replace(/^#+ /, "")));
          expect(headings, `${page}: ${target}`).to.include(anchor);
        }
      }
    });
  }
});

describe("Docs: the test counts the README states are the real counts", function () {
  this.timeout(180_000);

  /** Lists the tests in a folder without running them, using Mocha's dry-run mode through the Hardhat config. */
  function count(dir: "test/unit" | "test/fork"): number {
    const file = join(tmpdir(), `sluice-count-${process.pid}-${dir.replace("/", "-")}.json`);
    const env: NodeJS.ProcessEnv = { ...process.env, SLUICE_COUNT_FILE: file, SLUICE_TEST_DIR: dir };
    delete env.FORK;
    const run = spawnSync(process.execPath, [require.resolve("hardhat/internal/cli/bootstrap.js"), "test", "--no-compile"], {
      cwd: root,
      env,
      encoding: "utf8",
    });
    expect(existsSync(file), `the count run wrote its totals: ${run.stderr.slice(0, 300)}`).to.equal(true);
    const stats = (JSON.parse(readFileSync(file, "utf8")) as { stats: { tests: number; failures: number } }).stats;
    expect(stats.failures, "a count-only run runs nothing, so nothing fails").to.equal(0);
    return stats.tests;
  }

  const stated = (command: string) => {
    const match = new RegExp(`\`${command}\` runs \\*\\*(\\d+)\\*\\* tests`).exec(section(README, "Safety and tests"));
    expect(match, `the README states how many tests ${command} runs`).to.not.equal(null);
    return Number(match![1]);
  };

  it("pnpm test runs as many tests as the README says", () => {
    expect(count("test/unit")).to.equal(stated("pnpm test"));
  });

  it("pnpm test:fork runs as many tests as the README says", () => {
    expect(count("test/fork")).to.equal(stated("pnpm test:fork"));
  });
});

describe("Docs: the gas report", () => {
  const report = parseGasReport(read("docs/GAS.md"));

  it("has every operation, in order, and a batch of 1, 10 and 50 in both scenarios", () => {
    expect(report.singles.map((s) => s.label)).to.deep.equal([...SINGLE_OPERATIONS]);
    for (const scenario of ["A", "B"] as const) {
      expect(report.batches.filter((b) => b.scenario === scenario).map((b) => b.size)).to.deep.equal([...BATCH_SIZES]);
    }
  });

  it("states a basis: the gas price, the QIE price, the block it was measured at, and where each came from", () => {
    expect(report.gasPriceWei).to.be.greaterThan(0n);
    expect(report.qiePriceMicroUsd).to.be.greaterThan(0n);
    expect(report.forkBlock).to.be.greaterThan(11_000_000);
    expect(report.blockGasLimit).to.be.greaterThan(0n);
    const md = read("docs/GAS.md");
    expect(md).to.match(/\| Gas price \| [\d.]+ gwei \| .+ \|/);
    expect(md).to.match(/\| QIE price \| \$\d+\.\d{6} \| .+ \|/);
    expect(md).to.contain("Nothing was sent to QIE");
  });

  it("every cost in the file is exactly the gas times the stated gas price and QIE price", () => {
    const { gasPriceWei: price, qiePriceMicroUsd: usd } = report;
    for (const s of report.singles) {
      expect(s.qie, `${s.label} QIE`).to.equal(qieCost(s.gas, price));
      expect(s.usd, `${s.label} USD`).to.equal(usdCost(s.gas, price, usd));
    }
    for (const b of report.batches) {
      const per = b.gas / BigInt(b.size);
      expect(b.perIntent, `batch ${b.size} per intent`).to.equal(per);
      expect(b.qie, `batch ${b.size} QIE`).to.equal(qieCost(per, price));
      expect(b.usd, `batch ${b.size} USD`).to.equal(usdCost(per, price, usd));
    }
  });

  it("states the cost of a start with no QIE, from the SDK's signed gas limits and the measured transfer, and quotes no stale limit", () => {
    expect(START_APPROVE_GAS_LIMIT, "the report's approve limit is the SDK's").to.equal(ONBOARD_APPROVE_GAS);
    expect(START_DEPOSIT_GAS_LIMIT, "the report's deposit limit is the SDK's").to.equal(ONBOARD_DEPOSIT_GAS);
    const transfer = report.singles.find((s) => s.label.startsWith("QIE top-up transfer"))!.gas;
    const md = read("docs/GAS.md");
    expect(md).to.contain(`${qieCost(SIGNED_START_GAS + transfer, report.gasPriceWei)} QIE in all`);
    expect(md).to.contain(`(${withCommas(SIGNED_START_GAS)} gas at the price above, ${qieCost(SIGNED_START_GAS, report.gasPriceWei)} QIE)`);
  });

  it("the numbers are consistent with each other", () => {
    const gas = (label: string) => report.singles.find((s) => s.label === label)!.gas;
    expect(gas("Deposit, first for this payer")).to.be.greaterThan(gas("Deposit, later"));
    expect(gas("Settle, first payment to a builder")).to.be.greaterThan(gas("Settle, later payment"));
    expect(gas("QUSDC transfer to a new holder (for comparison)")).to.be.within(50_000n, 54_000n);
    expect(gas("QUSDC transfer to an existing holder (for comparison)")).to.be.within(33_000n, 37_000n);
    expect(gas("QIE top-up transfer by a facilitator, for a wallet with no QIE"), "a plain transfer of QIE costs 21,000 gas").to.equal(21_000n);
    for (const scenario of ["A", "B"] as const) {
      const rows = report.batches.filter((b) => b.scenario === scenario);
      for (let i = 1; i < rows.length; i++) {
        expect(rows[i]!.gas).to.be.greaterThan(rows[i - 1]!.gas);
        expect(rows[i]!.perIntent).to.be.lessThanOrEqual(rows[i - 1]!.perIntent);
      }
    }
    const a50 = report.batches.find((b) => b.scenario === "A" && b.size === 50)!;
    const b50 = report.batches.find((b) => b.scenario === "B" && b.size === 50)!;
    expect(b50.gas, "different payers and builders cost more than one pair").to.be.greaterThan(a50.gas);
  });

  it("does the cost arithmetic exactly, with no floating point", () => {
    expect(qieCost(100_000n, 1_125_000_000n)).to.equal("0.00011250");
    expect(usdCost(100_000n, 1_125_000_000n, 164_378n)).to.equal("0.00001849");
    expect(usdCost(0n, 1_125_000_000n, 164_378n)).to.equal("0.00000000");
    expect(formatGwei(1_125_000_000n)).to.equal("1.125 gwei");
    expect(formatMicro(164_378n)).to.equal("$0.164378");
    expect(withCommas(4_294_967_295n)).to.equal("4,294,967,295");
  });

  it("writes a report that reads back to the same numbers", () => {
    const basis = {
      date: "2026-01-01", forkBlock: 12_000_000, blockGasLimit: 4_294_967_295n, gasPriceWei: 2_000_000_000n,
      gasPriceSource: "a test", qiePriceMicroUsd: 500_000n, qiePriceSource: "a test",
    };
    const singles = SINGLE_OPERATIONS.map((label, i) => ({ label, gas: 50_000n + BigInt(i) * 1_111n }));
    const batches = (["A", "B"] as const).flatMap((scenario) => BATCH_SIZES.map((size) => ({ scenario, size, gas: BigInt(size) * 60_000n + 21_000n })));
    const parsed = parseGasReport(renderGasReport(basis, singles, batches));
    expect(parsed.gasPriceWei).to.equal(2_000_000_000n);
    expect(parsed.qiePriceMicroUsd).to.equal(500_000n);
    expect(parsed.forkBlock).to.equal(12_000_000);
    expect(parsed.singles.map((s) => s.gas)).to.deep.equal(singles.map((s) => s.gas));
    expect(parsed.batches.map((b) => b.gas)).to.deep.equal(batches.map((b) => b.gas));
    expect(parsed.singles[0]!.qie).to.equal(qieCost(singles[0]!.gas, 2_000_000_000n));
  });
});

describe("Docs: the risks document says what the tests and the chain showed", () => {
  const risks = read("docs/RISKS.md");

  it("names QUSDC's admin power with the real addresses and role", () => {
    expect(risks).to.match(/^## 1\. QUSDC's admin can burn any holder's balance/m);
    for (const needle of [
      "0x3F43DA82eC9A4f5285F10FaF1F26EcA7319E5DA5",
      "0xdC20F1fee9e03184ddabcCe96F01E3c570E43D45",
      "0xe1acec6312eb701D4A14De700CCec8DeE17a8D28",
      "VAULT_ROLE",
      "DEFAULT_ADMIN_ROLE",
      "burn(address,uint256)",
      "solvency()",
    ]) {
      expect(risks, needle).to.contain(needle);
    }
  });

  it("every file it cites as a test exists", () => {
    const cited = [...risks.matchAll(/`(test\/[^`]+)`/g)].map((m) => m[1] as string);
    expect(cited.length).to.be.greaterThan(3);
    for (const path of cited) expect(existsSync(join(root, path)), path).to.equal(true);
  });

  it("has a table of what the owner can and cannot do, and a list of what was not tested", () => {
    expect(risks).to.match(/^## 2\. What the Sluice owner can and cannot do/m);
    expect((risks.match(/^\| Can \|/gm) ?? []).length).to.equal(2);
    expect((risks.match(/^\| Cannot \|/gm) ?? []).length).to.equal(5);
    expect(risks).to.match(/^## 7\. What was not tested/m);
    // What was not tested on the live chain follows the evidence file.
    if (mainnetRows === 0) expect(risks).to.contain("Anything on QIE mainnet or testnet");
    else {
      expect(risks).to.contain("Anything on QIE mainnet beyond what the rows of `docs/EVIDENCE.md` show");
      expect(risks).to.not.match(/has no rows|has never been written|row has never been written/i);
    }
  });

  it("names exactly the kinds of claim that have a mainnet row, and the ones that have none, as the evidence file does", () => {
    const kinds: string[] = [...CLAIM_TYPES];
    // A claim cell may carry more after the claim type (a top-up's hash, a tool's name).
    const recorded = new Set(evidenceRows.filter((r) => r.network === "mainnet").map((r) => (r.claim ?? "").split(/[\s(:,]+/)[0] ?? ""));
    for (const kind of recorded) expect(kinds, `a claim type this test knows: ${kind}`).to.include(kind);
    if (recorded.size === 0) return;
    const bullet = /- Part of the recorder against a real QIE network\.[\s\S]*?(?=\n- )/.exec(risks.replace(/\r\n/g, "\n"))?.[0] ?? "";
    const [have, rest] = bullet.split("have no mainnet row");
    if (testnetRows === 0) expect(bullet).to.contain("No testnet row has been written");
    if (kinds.every((kind) => recorded.has(kind))) {
      expect(rest, "no kind is said to have no mainnet row when every kind has one").to.equal(undefined);
      const listed = bullet.split("every claim it knows has a mainnet row:")[1]?.split(". ")[0] ?? "";
      for (const kind of kinds) expect(listed, `${kind} is named`).to.contain(`\`${kind}\``);
      return;
    }
    expect(bullet).to.not.contain("every claim it knows has a mainnet row");
    const before = (have ?? "").split(". The claims ");
    for (const kind of kinds) {
      if (recorded.has(kind)) expect(before[0], `${kind} has a mainnet row`).to.contain(`\`${kind}\``);
      else expect(before[1], `${kind} has no mainnet row`).to.contain(`\`${kind}\``);
    }
    expect(rest, "the bullet says where the rest were run").to.not.equal(undefined);
  });

  it("dates every measurement of the live chain", () => {
    expect(risks).to.contain("2026-11-18");
    expect(risks).to.match(/read-only/);
  });
});

// What the pages say has happened on mainnet, counted from docs/EVIDENCE.md. No figure is written down here: a new row changes what is
// expected, and a page that still states the old figure fails.
const WORDS = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen", "twenty"];
const inWords = (n: number): string => WORDS[n] ?? String(n);
/** The call made through the hosted services. Which server took it is not something a row shows, so the pages say what rests on what. */
const HOSTED = "0x084cb6fc8ae736edaca183bdbaa1917335e4de63b0d67ab5950229efb83b6873";

type Pages = { readme: string; risks: string; outreach: string };

/** Everything the three pages state about mainnet that the evidence rows given do not bear out, in words. */
function mainnetFigureProblems(rows: readonly EvidenceRow[], pages: Pages, founders: ReadonlySet<string>): string[] {
  const problems: string[] = [];
  const must = (holds: boolean, problem: string): void => void (holds || problems.push(problem));
  const flat = (text: string): string => text.replace(/\s+/g, " ");
  const mainnet = rows.filter((r) => r.network === "mainnet");
  const claimed = (claim: string): EvidenceRow[] => mainnet.filter((r) => (r.claim ?? "").split(" ")[0] === claim);
  const paid = claimed("paid-call-settlement");
  const batches = new Set(claimed("settle-batch").map((r) => r.hash.toLowerCase()));
  const withBatch = paid.filter((r) => batches.has(r.hash.toLowerCase())).length;
  const withdrawals = claimed("withdraw").length;
  const day = (r: EvidenceRow | undefined): string => r?.date.slice(0, 10) ?? "";
  const newest = (of: readonly EvidenceRow[]): EvidenceRow | undefined => [...of].sort((a, b) => a.date.localeCompare(b.date)).at(-1);
  const outside = paid.filter((r) => !founders.has(r.who.toLowerCase()));
  const text = { README: flat(pages.readme), RISKS: flat(pages.risks), OUTREACH: flat(pages.outreach) };
  const evidence = flat(subsection(pages.readme, "What the mainnet rows show"));
  const notTested = flat(pages.risks.split("## 7. What was not tested")[1]?.split("\n## 8.")[0] ?? "");
  const facts = flat(pages.outreach.split("## 1.")[0] ?? "");

  // Every "<number> <what>" a page states is held to the count, and the page has to state it.
  const states = (page: keyof typeof text, what: RegExp, count: number): void => {
    const found = [...text[page].matchAll(new RegExp(`\\b(${WORDS.join("|")}|\\d+) (?:${what.source})`, "gi"))];
    must(found.length > 0, `${page} states no number before: ${what.source}`);
    for (const m of found) must([inWords(count), String(count)].includes((m[1] as string).toLowerCase()), `${page} says "${m[0]}", and the file has ${count}`);
  };
  const PAID = /paid(?:-call)? (?:calls? settled|calls? have settled|settlements)\b/;
  for (const page of ["README", "RISKS", "OUTREACH"] as const) states(page, PAID, paid.length);
  states("RISKS", /settlements submitted by someone other than/, paid.length);
  for (const page of ["README", "OUTREACH"] as const) states(page, /withdrawals\b/, withdrawals);

  const listed = `${inWords(paid.length)} paid-call settlements ${withBatch === paid.length ? "and their batches" : `and the batches of ${inWords(withBatch)} of them`}`;
  const lists = pages.readme.split("\n").filter((l) => l.includes("paid-call settlements"));
  must(lists.length > 0 && lists.every((l) => l.includes(listed)), `README: each list of the rows should say "${listed}"`);
  const asOf = `as of ${day(newest(mainnet))}, all of it founder-run: ${mainnet.length} rows, among them`;
  must(text.OUTREACH.includes(asOf), `OUTREACH should say "${asOf}"`);

  for (const row of paid) {
    const tool = /\(tool ([a-z_]+)\)/.exec(row.claim ?? "")?.[1] ?? "(a row with no tool)";
    const amount = Number(row.amount).toFixed(3);
    for (const [where, at] of [["README's Evidence section", evidence], ["RISKS section 7", notTested], ["OUTREACH's facts", facts]] as const) {
      must(at.includes(tool) && at.includes(amount), `${where} does not give ${tool} and ${amount} for ${row.hash}`);
    }
    must(evidence.includes(day(row)), `README's Evidence section does not give the day ${day(row)}`);
    must(notTested.includes(day(row)), `RISKS section 7 does not give the day ${day(row)}`);
  }

  const none = /outside payers are still 0|0 distinct (?:outside )?payers/;
  for (const [page, at] of Object.entries(text)) {
    must(none.test(at) === (outside.length === 0), outside.length === 0 ? `${page} does not say that outside payers are none` : `${page} still says outside payers are none, and a paid call is from a wallet that is not listed`);
  }
  if (outside.length === 0) {
    for (const [where, at, said] of [
      ["README", evidence, /`pnpm evidence:summary`, run on (\d{4}-\d{2}-\d{2})/],
      ["RISKS", notTested, /counted 0 paid calls, 0 distinct payers and 0 distinct builders from outside it on (\d{4}-\d{2}-\d{2})/],
    ] as const) {
      const on = said.exec(at)?.[1] ?? "";
      must(on >= day(newest(paid)), `${where}: the summary is of ${on || "no date"}, older than the newest paid call, of ${day(newest(paid))}`);
    }
  }

  const hosted = paid.find((r) => r.hash.toLowerCase() === HOSTED);
  must(hosted !== undefined, "the file has no paid-call-settlement row for the hosted call");
  must(hosted === undefined || founders.has(hosted.who.toLowerCase()), "the hosted call's payer is not a listed wallet");
  must(evidence.includes(HOSTED), "README's Evidence section does not give the hosted call's transaction");
  for (const [where, at] of [["README's Evidence section", evidence], ["RISKS section 7", notTested]] as const) {
    must(/`paid-call-settlement` row(?: of \d{4}-\d{2}-\d{2})? shows that the payment settled\. The tool's response was shown by the client in that run/.test(at), `${where} does not say what the row shows and what the client showed`);
    must(/founder[ -]wallets?\b/i.test(at), `${where} does not say that it is a founder-wallet call`);
    must(/no row shows which server took the call/.test(at), `${where} does not say that no row shows the server`);
    // While the file has no settle-batch row for it, that is said; once it has one, it must not be.
    must(/no `settle-batch` row/.test(at) !== batches.has(HOSTED), batches.has(HOSTED) ? `${where} still says there is no \`settle-batch\` row, and there is one` : `${where} does not say there is no \`settle-batch\` row`);
  }
  const saysLatest = [evidence, text.OUTREACH].filter((at) => /\blatest\b[^.]{0,80}\bhosted\b/i.test(at)).length;
  must(saysLatest === (newest(paid)?.hash.toLowerCase() === HOSTED ? 2 : 0), "the README's part on the rows and OUTREACH call the hosted call the latest exactly while it is");
  return problems;
}

describe("Docs: the pages' figures for mainnet are counted from docs/EVIDENCE.md", () => {
  const founders = founderAddresses(parseFounderList(JSON.parse(read("docs/founder-wallets.json"))));
  const pages: Pages = { readme: read("README.md"), risks: read("docs/RISKS.md"), outreach: read("docs/OUTREACH.md") };
  const hosted = evidenceRows.find((r) => r.hash.toLowerCase() === HOSTED && (r.claim ?? "").startsWith("paid-call-settlement")) as EvidenceRow;
  /** The problems found when rows that are not in the file are added to it, in memory only. */
  const withRows = (...more: Array<Partial<EvidenceRow>>) => mainnetFigureProblems([...evidenceRows, ...more.map((over) => ({ ...hosted, ...over }))], pages, founders).join("\n");

  it("nothing the README, the risks or the outreach drafts state about mainnet differs from the file", () => {
    expect(mainnetFigureProblems(evidenceRows, pages, founders)).to.deep.equal([]);
  });

  it("controls: a settle-batch row recorded for the hosted call makes every page that says otherwise fail", () => {
    // True while the file has no such row. Once it is recorded, the pages and this control change with it.
    if (evidenceRows.some((r) => r.hash.toLowerCase() === HOSTED && r.claim === "settle-batch")) return;
    const found = withRows({ claim: "settle-batch" });
    expect(found).to.contain("paid-call settlements and their batches");
    expect(found).to.contain("README's Evidence section still says there is no `settle-batch` row");
    expect(found).to.contain("RISKS section 7 still says there is no `settle-batch` row");
    expect(found).to.contain(`${evidenceRows.filter((r) => r.network === "mainnet").length + 1} rows, among them`);
  });

  it("controls: a further paid call is noticed, in every figure it changes", () => {
    const found = withRows({ hash: `0x${"ab".repeat(32)}`, date: "2099-01-01T00:00:00Z" });
    for (const page of ["README", "RISKS", "OUTREACH"]) expect(found).to.match(new RegExp(`^${page} says "\\w+ paid`, "m"));
    expect(found).to.contain("README: the summary is of");
    expect(found).to.contain("RISKS section 7 does not give the day 2099-01-01");
    // The pages call the hosted call the latest only while it is the newest paid call. The payment of 2026-12-02 is newer, so they do not,
    // and a call newer still leaves nothing there to fix. While the hosted call is the newest, a newer call makes them fail.
    const newest = [...evidenceRows].filter((r) => (r.claim ?? "").startsWith("paid-call-settlement")).sort((a, b) => a.date.localeCompare(b.date)).at(-1);
    const FLAG = "call the hosted call the latest exactly while it is";
    if (newest?.hash.toLowerCase() === HOSTED) expect(found).to.contain(FLAG);
    else expect(found, "no page calls the hosted call the latest, so nothing is left behind").to.not.contain(FLAG);
    // The rule still bites: a page that calls the hosted call the latest, while a newer paid call is in the file, is caught.
    const claimsLatest = mainnetFigureProblems(evidenceRows, { ...pages, outreach: pages.outreach.replace("The call of 2026-11-30 went through the hosted", "The latest of them, on 2026-11-30, went through the hosted") }, founders);
    if (newest?.hash.toLowerCase() !== HOSTED) expect(claimsLatest.join("\n")).to.contain(FLAG);
  });

  it("controls: a paid call from a wallet that is not listed ends every statement that outside payers are none", () => {
    const found = withRows({ hash: `0x${"cd".repeat(32)}`, who: `0x${"12".repeat(20)}` });
    for (const page of ["README", "RISKS", "OUTREACH"]) expect(found).to.contain(`${page} still says outside payers are none`);
  });

  it("controls: a figure left behind on a page, or a statement taken off it, is noticed", () => {
    const paidCount = evidenceRows.filter((r) => r.network === "mainnet" && (r.claim ?? "").startsWith("paid-call-settlement")).length;
    const [right, wrong] = [inWords(paidCount), inWords(paidCount - 1)];
    expect(pages.readme, "the README states the count in words").to.contain(`${right} paid-call settlements`);
    const stale = mainnetFigureProblems(evidenceRows, { ...pages, readme: pages.readme.replace(`${right} paid-call settlements`, `${wrong} paid-call settlements`) }, founders);
    expect(stale.join("\n")).to.match(new RegExp(`README says "${wrong} paid-call settlements", and the file has ${paidCount}`));
    const silent = mainnetFigureProblems(evidenceRows, { ...pages, risks: pages.risks.replace(/response was shown by the client/, "response was seen") }, founders);
    expect(silent).to.deep.equal(["RISKS section 7 does not say what the row shows and what the client showed"]);
  });
});

describe("Docs: the previous project name appears only in the rename row", () => {
  // The project was renamed on 2026-11-19. This test is the standing search: it finds the old name in any case in
  // every file name and file body of the project, and allows exactly one place, the rename row in DECISIONS.md.
  // The old name is assembled from pieces so that this file does not contain it either.
  const OLD = ["pay", "meter"].join("");
  // "generated" holds copies of the documents (DECISIONS.md and the dated pre-build record), which are checked at their source.
  // Secret files are left out by safeReaddir before anything is opened.
  const skip = new Set(["node_modules", "artifacts", "cache", "dist", ".git", ".next", "generated"]);
  const walk = (dir: string): string[] =>
    safeReaddir(join(root, dir)).flatMap((name) => {
      if (skip.has(name)) return [];
      const rel = dir ? `${dir}/${name}` : name;
      return statSync(join(root, rel)).isDirectory() ? [rel, ...walk(rel)] : [rel];
    });
  const entries = walk("");

  it("no file or folder name contains it, in any case", () => {
    expect(entries.filter((path) => path.toLowerCase().includes(OLD))).to.deep.equal([]);
  });

  // docs/PREBUILD-VERIFICATION.md carries the previous name in its dated title and is kept as supplied (see the claims scan above).
  it("no file contains it, in any case, except DECISIONS.md and the dated pre-build record", () => {
    const hits: string[] = [];
    for (const path of entries) {
      if (statSync(join(root, path)).isDirectory()) continue;
      const bytes = readFileSync(join(root, path));
      if (bytes.includes(0)) continue; // binary
      if (bytes.toString("utf8").toLowerCase().includes(OLD)) hits.push(path);
    }
    expect(hits).to.deep.equal(["DECISIONS.md", "docs/PREBUILD-VERIFICATION.md"]);
  });

  it("in DECISIONS.md it appears only inside the one rename item, which says what changed", () => {
    const lines = read("DECISIONS.md").split("\n");
    const start = lines.findIndex((line) => /^\d+\. \*\*The project was renamed/.test(line));
    expect(start, "the rename is a numbered decision").to.be.greaterThan(-1);
    let end = start + 1;
    while (end < lines.length && lines[end] && !/^\d+\. \*\*/.test(lines[end] as string) && !(lines[end] as string).startsWith("#")) end++;
    const outside = lines.filter((line, i) => (i < start || i >= end) && line.toLowerCase().includes(OLD));
    expect(outside, "no other line may name the old project").to.deep.equal([]);
    const item = lines.slice(start, end).join("\n");
    expect(item.toLowerCase()).to.contain(OLD);
    expect(item).to.contain("2026-11-19");
    expect(item).to.contain("founder decision");
    for (const changed of ["SLUICE_*", "SLUICE_APPROVE", "SluiceRouter", "SluiceAgentVault", "ISluiceErrors"]) {
      expect(item, changed).to.contain(changed);
    }
  });
});

describe("Docs: the README says nothing is Live without a verified evidence row", () => {
  const rows = parseStatusTable(README)!;
  const tableLines = new Set(rows.map((r) => r.line));

  it("fails the build if any surface is marked Live and docs/EVIDENCE.md has no verified mainnet row for it", () => {
    expect(checkStatusTable(rows, evidenceRows, (path) => existsSync(join(root, path)))).to.deep.equal([]);
    if (mainnetRows === 0) expect(rows.filter((r) => r.status === "Live")).to.deep.equal([]);
  });

  it("finds no Live status, and no unconditional use of the word, anywhere else in the README or the package READMEs", () => {
    for (const file of ["README.md", "packages/sdk/README.md", "packages/facilitator/README.md", "packages/proxy/README.md", "packages/wallet-mcp/README.md", "examples/paid-tools/README.md", "docs/SPEC.md"]) {
      expect(scanLiveWord(file, read(file), mainnetRows, file === "README.md" ? tableLines : new Set()), file).to.deep.equal([]);
    }
  });

  describe("controls: the scan catches what it should and leaves honest text alone", () => {
    const found = (text: string, rows_ = 0) => scanLiveWord("x.md", text, rows_).map((f) => f.rule);
    it("flags a Live status in another table, even with evidence-sounding words around it", () => {
      expect(found("| Part | Status |\n| --- | --- |\n| Proxy | Live |")).to.deep.equal(["no Live status outside the status table"]);
      expect(found("| Proxy | Live | after the evidence |", 1)).to.deep.equal(["no Live status outside the status table"]);
    });
    it("flags a sentence that says something is Live while there is no mainnet row, and allows it once there is one", () => {
      expect(found("The proxy is Live for everyone.")).to.deep.equal(["no unconditional Live without a mainnet evidence row"]);
      expect(found("The proxy is Live for everyone.", 1)).to.deep.equal([]);
    });
    it("leaves conditional and negated sentences alone", () => {
      for (const text of [
        "Nothing is Live yet.",
        "A surface is marked Live only when docs/EVIDENCE.md holds a verified mainnet row for it. None does, so no surface is marked Live.",
        "It will be Live after the evidence exists.",
        "```text\n| X | Live |\n```",
      ]) {
        expect(found(text), text).to.deep.equal([]);
      }
    });
    it("leaves the status table to checkStatusTable", () => {
      const status = "| Surface | Status | Evidence |\n| --- | --- | --- |\n| X | Live | `Deposited` |";
      expect(scanLiveWord("x.md", status, 0, new Set([3])).map((f) => f.rule)).to.deep.equal([]);
      const bad = [{ surface: "X", status: "Live", evidence: "`Deposited`", line: 3 }];
      expect(checkStatusTable(bad, [], () => true)[0]).to.match(/no verified mainnet Deposited row/);
    });
  });
});

describe("Docs: the README does not say what the founder did", () => {
  const body = README;
  // Claims about the founder's own actions are theirs to make in docs/FOUNDER-LOG.md. The README may refer to the log and to the
  // founder's role in what they run (git, the network), but may not say the founder decided, explained, tested or reviewed anything.
  const CLAIMS = /(?:^|[.!?]\s+)The founder (set|made|decided|directed|explained|understood|reviewed|tested|wrote|designed|chose|approved|verified|ran|understands|has explained|has reviewed|has tested|did)\b/m;

  it("has no sentence that attributes decisions, understanding, tests or reviews to the founder", () => {
    expect(CLAIMS.exec(body)?.[0] ?? null).to.equal(null);
  });

  it("controls: the pattern catches such sentences", () => {
    for (const text of ["The founder decided the product.", "The founder explained every contract.", "It was built. The founder reviewed the code.", "The founder set the design."]) {
      expect(CLAIMS.test(text), text).to.equal(true);
    }
    expect(CLAIMS.test("What the founder decided is for the founder to record in the log.")).to.equal(false);
  });

  it("points at a founder log that is a template with the four headings and no entries", () => {
    const log = read("docs/FOUNDER-LOG.md");
    for (const heading of ["## Decisions the founder made", "## Parts the founder has explained", "## Tests the founder ran", "## Reviews"]) {
      expect(log, heading).to.contain(heading);
    }
    expect(log).to.match(/^This file is a template\./m);
    const filled = log.split("\n").filter((l) => /^\| \d{4}-\d{2}-\d{2}/.test(l));
    expect(filled, "no entry has been written for the founder").to.deep.equal([]);
  });
});

describe("Docs: the numbers the testing page gives about the tooling are the real ones", () => {
  it("states how many changes the mutation check makes, and it is the length of the list", () => {
    const match = /`pnpm mutation:check` changes one condition at a time in the verification, budget and cap code, (\d+) changes in all/.exec(read("docs/TESTING.md"));
    expect(match, "the testing page states the number of mutations").to.not.equal(null);
    expect(Number(match![1])).to.equal(MUTATIONS.length);
    expect(read("DECISIONS.md")).to.contain(`It has ${MUTATIONS.length} changes`);
  });

  it("states how many changes the web mutation check makes, and it is the length of its list", () => {
    const match = /`pnpm mutation:web` changes one condition at a time in the web app's logic, (\d+) changes in all/.exec(read("docs/TESTING.md"));
    expect(match, "the testing page states the number of web mutations").to.not.equal(null);
    expect(Number(match![1])).to.equal(WEB_MUTATIONS.length);
  });

  it("states how many changes the go-live mutation check makes, and it is the length of its list", () => {
    const match = /`pnpm mutation:live` changes one condition at a time in the go-live code, (\d+) changes in all/.exec(read("docs/TESTING.md"));
    expect(match, "the testing page states the number of go-live mutations").to.not.equal(null);
    expect(Number(match![1])).to.equal(LIVE_MUTATIONS.length);
    // 30 for the journal and the recorder, 43 for the mainnet path's guards and tools, and V01 to V66 for the hosted services' guards.
    // The lower figure is the number there are now, so that none is dropped unnoticed.
    expect(LIVE_MUTATIONS.length).to.be.within(139, 180);
    expect(new Set(LIVE_MUTATIONS.map((m) => m.id)).size, "no two share an id").to.equal(LIVE_MUTATIONS.length);
  });

  it("every web command the README gives is a script, and the web app's own pages and checks exist", () => {
    const pkg = JSON.parse(read("package.json")) as { scripts: Record<string, string> };
    for (const name of ["lint", "web:content", "web:build", "web:start", "web:dev", "web:e2e", "web:shots", "mutation:web"]) {
      expect(pkg.scripts, name).to.have.property(name);
      expect(README, name).to.contain(`pnpm ${name}`);
    }
    for (const file of ["scripts/web-e2e.ts", "scripts/web-shots.ts", "scripts/mutation-web.ts", "scripts/web-content.ts", "apps/web/scripts/og.mjs"]) {
      expect(existsSync(join(root, file)), file).to.equal(true);
    }
  });

  it("every program the README starts has a script, and each script's file exists once built", () => {
    const pkg = JSON.parse(read("package.json")) as { scripts: Record<string, string> };
    for (const name of ["start:facilitator", "start:proxy", "start:wallet", "start:paid-tools", "build", "evidence:summary", "mutation:check", "spec:vectors"]) {
      expect(pkg.scripts, name).to.have.property(name);
    }
    for (const dir of ["packages/sdk", "packages/facilitator", "packages/proxy", "packages/wallet-mcp", "examples/paid-tools"]) {
      expect(existsSync(join(root, dir, "tsconfig.json")), `${dir}/tsconfig.json`).to.equal(true);
      expect(existsSync(join(root, dir, "package.json")), `${dir}/package.json`).to.equal(true);
    }
  });

  it("the package versions in every package.json are exact, never a range", () => {
    for (const dir of ["", "packages/sdk", "packages/facilitator", "packages/proxy", "packages/wallet-mcp", "examples/paid-tools"]) {
      const pkg = JSON.parse(read(join(dir, "package.json"))) as { dependencies?: Record<string, string>; devDependencies?: Record<string, string> };
      for (const [name, version] of Object.entries({ ...pkg.dependencies, ...pkg.devDependencies })) {
        if (version.startsWith("workspace:")) continue;
        expect(version, `${dir || "root"}: ${name}`).to.match(/^\d+\.\d+\.\d+$/);
      }
    }
  });
});
