// What each component shows in each state, rendered to HTML. The browser tests cover clicking; these cover the words and the links.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect } from "chai";
import * as ts from "typescript";
import type { EvidenceRow } from "../../../src/evidence";
import { BuilderDashboard } from "../../../apps/web/src/components/builder-dashboard";
import { vaultVerifiedClaims } from "../../../src/claims";
import { ContractsNote, EvidenceTable, SummaryPending, SummaryView } from "../../../apps/web/src/components/evidence-view";
import { MAINNET, TESTNET } from "../../../apps/web/src/lib/networks";
import { content } from "../../../apps/web/src/lib/content";
import { explorerShowsVault } from "../../../src/vault-record";
import { parseFounderList } from "../../../src/summary";
import { countOwn, ownFootnote } from "../../../apps/web/src/lib/own-rows";
import { EVENT_LINE, FOOTER_LINKS, Footer } from "../../../apps/web/src/components/footer";
import { PayerDashboard } from "../../../apps/web/src/components/payer-dashboard";
import { EMPTY_MAINNET, FORK_LABEL, ProofStrip } from "../../../apps/web/src/components/proof-strip";
import type { ForkSample } from "../../../apps/web/src/components/proof-strip";
import { RiskResult } from "../../../apps/web/src/components/risk-panel";
import { SecurityView } from "../../../apps/web/src/components/security-view";
import { DEMO_VIDEO_URL, QUSDC_FINDING } from "../../../apps/web/src/content/copy";
import { StatusBadge, StatusGrid } from "../../../apps/web/src/components/status-badge";
import { SimulationBanner } from "../../../apps/web/src/components/demo-simulation";
import { WalletBar } from "../../../apps/web/src/components/wallet-bar";
import { PUBLIC_ENV_NAMES, readConfig } from "../../../apps/web/src/lib/config";
import { FacilitatorPanel } from "../../../apps/web/src/components/demo-facilitator";
import { StatusDotPending } from "../../../apps/web/src/components/network-status";
import { validateFacilitatorUrl } from "../../../apps/web/src/lib/facilitator";
import { COMPONENTS } from "../../../apps/web/src/status";
import type { ComponentStatus } from "../../../apps/web/src/status";
import { h, html, textOf, withApp } from "../../../apps/web/test-support/render";

const root = join(__dirname, "..", "..", "..");
const hash = (c: string) => `0x${c.repeat(64)}`;
const who = "0x3F43DA82eC9A4f5285F10FaF1F26EcA7319E5DA5";
const row = (network: "mainnet" | "testnet", over: Partial<EvidenceRow> = {}): EvidenceRow => ({
  network,
  date: "2026-12-01T10:00:00Z",
  event: "Settled",
  hash: hash("a"),
  block: "12345",
  contract: who,
  amount: "0.010000",
  who,
  ...over,
});
const sample: ForkSample = {
  source: "local fork",
  note: "From a test run.",
  chainId: 1990,
  rows: [{ event: "Settled", amount: "0.010000", who, hash: hash("b"), block: 7 }],
};

describe("Web components: the proof strip", () => {
  it("says no mainnet transactions are recorded when there are none, and shows no sample it was not given", () => {
    const out = html(h(ProofStrip, { rows: [], sample: null, own: [] }));
    expect(out).to.contain(EMPTY_MAINNET);
    expect(out).to.not.contain("fork-sample");
    expect(out).to.not.contain("explorer");
  });

  it("shows a fork sample only with its label, with no explorer link, and says the hashes are not on QIE", () => {
    const out = html(h(ProofStrip, { rows: [], sample, own: [] }));
    expect(out).to.contain(FORK_LABEL);
    expect(out).to.contain(EMPTY_MAINNET);
    expect(out).to.contain("not on QIE");
    expect(out).to.not.match(/href="https:\/\/mainnet\.qie\.digital\/tx/);
    expect(out).to.contain('data-kind="fork"');
  });

  it("lists a mainnet row with a link to its transaction on the explorer, and hides the fork sample", () => {
    const out = html(h(ProofStrip, { rows: [row("mainnet")], sample, own: [] }));
    expect(out).to.contain(`href="https://mainnet.qie.digital/tx/${hash("a")}"`);
    expect(out).to.contain('data-kind="mainnet"');
    expect(out).to.not.contain(FORK_LABEL);
    expect(out).to.not.contain(EMPTY_MAINNET);
  });

  it("lists a testnet row only as a count, never as a mainnet transaction and never with a link", () => {
    const out = html(h(ProofStrip, { rows: [row("testnet")], sample: null, own: [] }));
    expect(out).to.contain("1 testnet transaction");
    expect(out).to.contain(EMPTY_MAINNET);
    expect(out).to.not.contain("mainnet.qie.digital/tx");
  });

  it("ignores a row whose hash is not a transaction hash", () => {
    const out = html(h(ProofStrip, { rows: [row("mainnet", { hash: "0x1234" })], sample: null, own: [] }));
    expect(out).to.contain(EMPTY_MAINNET);
    expect(out).to.not.contain('data-kind="mainnet"');
  });

  it("shows the newest rows first and no more than its limit", () => {
    const rows = Array.from({ length: 9 }, (_, i) => row("mainnet", { hash: hash(String(i + 1)) }));
    const out = html(h(ProofStrip, { rows, limit: 3, own: [] }));
    expect((out.match(/data-kind="mainnet"/g) ?? []).length).to.equal(3);
    expect(out.indexOf(hash("9").slice(0, 10))).to.be.lessThan(out.indexOf(hash("8").slice(0, 10)));
  });
});

describe("Web components: whose rows they are", () => {
  const mine = `0x${"AA".repeat(20)}`;
  const theirs = `0x${"bb".repeat(20)}`;
  const own = [mine.toLowerCase()];
  const rowsOf = (...whos: string[]) => whos.map((w, i) => row("mainnet", { who: w, hash: hash(String(i + 1)) }));
  const strip = (rows: EvidenceRow[]) => textOf(h(ProofStrip, { rows, own }));
  const table = (rows: EvidenceRow[]) => textOf(h(EvidenceTable, { network: "mainnet", rows, own }));

  const FOOTNOTE = "These are transactions from the project's own wallets.";
  const count = (text: string, part: string) => text.split(part).length - 1;

  it("says once under the transactions that they are from the project's own wallets, while all are", () => {
    for (const text of [strip(rowsOf(mine, mine)), table(rowsOf(mine, mine))]) expect(count(text, FOOTNOTE)).to.equal(1);
  });

  it("says how many are when only some are, never that these are, and nothing when none are", () => {
    for (const view of [strip, table]) {
      expect(view(rowsOf(mine, theirs, theirs))).to.contain("1 of these 3 records is from the project's own wallets.");
      expect(view(rowsOf(mine, mine, theirs))).to.contain("2 of these 3 records are from the project's own wallets.");
      expect(view(rowsOf(mine, theirs))).to.not.contain(FOOTNOTE);
      expect(view(rowsOf(theirs))).to.not.contain("own wallets");
    }
  });

  it("matches an address whatever its letter case, counts every row and not only the newest shown, and says nothing with no row", () => {
    expect(countOwn([{ who: mine }, { who: mine.toLowerCase() }, { who: theirs }], own)).to.equal(2);
    const many = rowsOf(theirs, mine, mine, mine, mine, mine, mine, mine);
    expect(textOf(h(ProofStrip, { rows: many, limit: 2, own }))).to.contain("7 of these 8 records are");
    for (const text of [strip([]), table([])]) expect(text).to.not.contain("own wallets");
    expect([ownFootnote(0, 0), ownFootnote(4, 0)]).to.deep.equal(["", ""]);
    expect(ownFootnote(4, 4)).to.equal(FOOTNOTE);
  });

  it("passes the pages the published list, and puts every table and list of rows through the footnote", () => {
    const published = parseFounderList(JSON.parse(readFileSync(join(root, "docs", "founder-wallets.json"), "utf8")));
    expect(content.ownAddresses).to.deep.equal(published.wallets.map((w) => w.address.toLowerCase()).sort());
    for (const network of ["mainnet", "testnet"] as const) {
      expect(content.evidence.own[network], network).to.equal(countOwn(content.evidence.rows.filter((r) => r.network === network), content.ownAddresses));
    }
    const source = (path: string) => readFileSync(join(root, "apps", "web", "src", ...path.split("/")), "utf8");
    for (const page of ["app/page.tsx", "app/evidence/page.tsx"]) {
      const text = source(page);
      expect(text, page).to.contain("own={content.ownAddresses}");
      // Neither page writes a count of rows of its own into its words: the lists and tables carry their footnote.
      expect([...text.matchAll(/\{(?:content\.evidence\.)?(mainnet|testnet)\}/g)], page).to.have.length(0);
    }
  });
});

describe("Web components: status badges", () => {
  const router = `0x${"11".repeat(20)}`;
  const vault = `0x${"22".repeat(20)}`;
  const badges = (rows: Array<{ network: "mainnet" | "testnet"; event: string }>) => [...html(h(StatusGrid, { rows, addresses: { router, vault } })).matchAll(/data-status="([^"]+)"/g)].map((m) => m[1]);

  it("says there is no mainnet record while no mainnet row shows a part, and shows no address as deployed", () => {
    const out = html(h(StatusGrid, { rows: [], addresses: { router, vault } }));
    for (const c of COMPONENTS) expect(out).to.contain(c.name);
    expect(badges([])).to.deep.equal(COMPONENTS.map(() => "No mainnet record"));
    expect(out).to.not.contain(router);
  });

  it("calls the contracts deployed only with a mainnet Deployed row, and links their addresses on the explorer", () => {
    expect(badges([{ network: "testnet", event: "Deployed" }])[0]).to.equal("No mainnet record");
    expect(badges([{ network: "mainnet", event: "Deployed" }])).to.deep.equal(["Deployed on QIE mainnet", "No mainnet record", "No mainnet record", "No mainnet record"]);
    const out = html(h(StatusGrid, { rows: [{ network: "mainnet", event: "Deployed" }], addresses: { router, vault } }));
    for (const address of [router, vault]) expect(out).to.contain(`https://mainnet.qie.digital/address/${address}`);
  });

  it("calls no program that runs off the chain deployed because payments settled, and says under the facilitator what such rows show", () => {
    // A Settled row shows a payment on the chain. No row says which program sent it.
    const settled = [{ network: "mainnet" as const, event: "Settled" }];
    expect(badges(settled)).to.deep.equal(COMPONENTS.map(() => "No mainnet record"));
    const note = "Mainnet rows show settlements, not which program sent them.";
    expect(textOf(h(StatusGrid, { rows: settled })).split(note)).to.have.length(2);
    for (const rows of [[], [{ network: "testnet" as const, event: "Settled" }]]) expect(textOf(h(StatusGrid, { rows }))).to.not.contain(note);
  });

  it("shows the repository's evidence file as it is: the contracts deployed, nothing else, and no word the file cannot support", () => {
    const text = textOf(h(StatusGrid, { rows: content.evidence.rows }));
    expect(badges(content.evidence.rows)).to.deep.equal(["Deployed on QIE mainnet", "No mainnet record", "No mainnet record", "No mainnet record"]);
    expect(text).to.not.match(/Tested on a fork|\bLive\b|In development/);
  });

  it("shows a part listed as Live as deployed only with a mainnet row for its events", () => {
    const live: ComponentStatus = { ...COMPONENTS[1]!, status: "Live", evidenceEvents: ["Settled"] };
    expect(html(h(StatusBadge, { component: live, rows: [] }))).to.contain('data-status="No mainnet record"');
    expect(html(h(StatusBadge, { component: live, rows: [{ network: "testnet", event: "Settled" }] }))).to.contain('data-status="No mainnet record"');
    expect(html(h(StatusBadge, { component: live, rows: [{ network: "mainnet", event: "Settled" }] }))).to.contain('data-status="Deployed on QIE mainnet"');
  });
});

describe("Web components: the demo's facilitator reader", () => {
  const panel = (env: Parameters<typeof readConfig>[0]) => html(withApp(h(FacilitatorPanel), readConfig(env)));

  it("offers QIE mainnet alone on a published site: no choice, no local node, no testnet", () => {
    for (const env of [{}, { NEXT_PUBLIC_DEV_NETWORKS: "" }, { NEXT_PUBLIC_DEV_NETWORKS: "0" }, { NEXT_PUBLIC_DEV_NETWORKS: "true" }]) {
      const out = panel(env);
      expect(out).to.contain("Checks a facilitator on QIE mainnet, chain 1990.");
      expect(out).to.not.match(/role="radio"|Local node|local network|testnet|127\.0\.0\.1|on this machine|1983/i);
    }
  });

  it("offers a local node and the testnet only with NEXT_PUBLIC_DEV_NETWORKS=1", () => {
    const out = panel({ NEXT_PUBLIC_DEV_NETWORKS: "1" });
    expect([...out.matchAll(/data-testid="target-(local|testnet|mainnet)"/g)].map((m) => m[1])).to.deep.equal(["local", "testnet", "mainnet"]);
    expect(out).to.contain("Local node or fork").and.to.contain("QIE testnet");
  });

  it("reads an address on this machine only in development", () => {
    const local = "http://127.0.0.1:8402";
    expect(validateFacilitatorUrl(local, { local: false })).to.deep.equal({ ok: false, reason: "Use an https address of a facilitator." });
    expect(validateFacilitatorUrl("https://localhost:8402", { local: false }).ok).to.equal(false);
    expect(validateFacilitatorUrl("ftp://nope", { local: false })).to.deep.equal({ ok: false, reason: "Use an https address of a facilitator." });
    expect(validateFacilitatorUrl("https://f.example", { local: false })).to.deep.equal({ ok: true, url: "https://f.example" });
    expect(validateFacilitatorUrl(local, { local: true }).ok).to.equal(true);
    expect(panel({ NEXT_PUBLIC_FACILITATOR_URL: local })).to.contain("Use an https address of a facilitator.");
    expect(panel({ NEXT_PUBLIC_FACILITATOR_URL: local, NEXT_PUBLIC_DEV_NETWORKS: "1" })).to.not.contain("Use an https address of a facilitator.");
  });
});

describe("Web components: the environment label of a published site", () => {
  const settings = ["NODE_ENV", ...PUBLIC_ENV_NAMES];
  /** The header's light as the server draws it, under these settings and no others. */
  const label = (env: Record<string, string>) => {
    const before = settings.map((name) => [name, process.env[name]] as const);
    try {
      for (const name of settings) delete process.env[name];
      Object.assign(process.env, env);
      return /<span class="net-dot-label">([^<]*)<\/span>/.exec(html(h(StatusDotPending)))![1];
    } finally {
      for (const [name, value] of before) {
        if (value === undefined) delete process.env[name];
        else process.env[name] = value;
      }
    }
  };

  it("reads Mainnet in a production build with the settings the hosting guide gives", () => {
    const guide = readFileSync(join(root, "docs", "HOSTING-VERCEL.md"), "utf8");
    const chain = /^\| `NEXT_PUBLIC_CHAIN_ID` \| public \| `(\d+)` \|/m.exec(guide)![1]!;
    expect(chain).to.equal("1990");
    expect(label({ NODE_ENV: "production", NEXT_PUBLIC_CHAIN_ID: chain })).to.equal("Mainnet");
    expect(label({ NODE_ENV: "production", NEXT_PUBLIC_CHAIN_ID: chain, NEXT_PUBLIC_RPC_URL: "https://rpc1mainnet.qie.digital/" })).to.equal("Mainnet");
  });

  it("reads Mainnet in a production build with nothing set, whatever the development flag says", () => {
    expect(label({ NODE_ENV: "production" })).to.equal("Mainnet");
    expect(label({ NODE_ENV: "production", NEXT_PUBLIC_DEV_NETWORKS: "1" })).to.equal("Mainnet");
  });

  it("does not read Mainnet for a build set to a local node or the testnet", () => {
    expect(label({ NODE_ENV: "production", NEXT_PUBLIC_RPC_URL: "http://127.0.0.1:8545" })).to.equal("Test chain");
    expect(label({ NODE_ENV: "production", NEXT_PUBLIC_CHAIN_ID: "1983" })).to.equal("Testnet");
  });
});

describe("Web components: the evidence view", () => {
  it("shows an empty table as empty, with the command that re-checks rows", () => {
    const out = html(h(EvidenceTable, { network: "mainnet", rows: [], own: [] }));
    expect(out).to.contain("No verified rows");
    expect(out).to.contain("pnpm evidence:check");
    expect(out).to.not.contain("<table");
  });

  it("shows a mainnet row with a dated explorer link, and a testnet row without a link", () => {
    const m = html(h(EvidenceTable, { network: "mainnet", rows: [row("mainnet")], own: [] }));
    expect(m).to.contain("2026-12-01T10:00:00Z");
    expect(m).to.contain(`https://mainnet.qie.digital/tx/${hash("a")}`);
    const t = html(h(EvidenceTable, { network: "testnet", rows: [row("testnet")], own: [] }));
    expect(t).to.not.contain("mainnet.qie.digital");
    expect(t).to.contain("2026-12-01T10:00:00Z");
  });

  it("does not mix networks", () => {
    expect(html(h(EvidenceTable, { network: "testnet", rows: [row("mainnet")], own: [] }))).to.contain("No verified rows");
  });

  describe("the router and the vault", () => {
    const router = "0xf6F4C1Cc954B1798d134750438ada58768978716";
    const vault = "0xC8bfECBF9Dc5d18943b38873705DeeE9D13d751B";
    const shown = { vault, readAt: "2026-11-26T06:11:51Z" };
    const note = (rows: EvidenceRow[], addresses: { router: string | null; vault: string | null } = { router, vault }, record: typeof shown | null = null, net = MAINNET) => h(ContractsNote, { rows, ...addresses, network: net, shown: record });
    /** Each paragraph is read as a paragraph: the heading above them runs into the first one when the tags are taken out. */
    const paragraphsOf = (node: ReturnType<typeof note>) => [...html(node).matchAll(/<p [^>]*>([\s\S]*?)<\/p>/g)].map((m) => (m[1] as string).replace(/<[^>]*>/g, " ").replace(/&#x27;/g, "'").replace(/\s+/g, " "));

    it("says the router's source is verified on the explorer only when a mainnet SourceVerified row says so", () => {
      const none = textOf(note([row("mainnet", { event: "Deployed" })]));
      expect(none).to.contain("No row says the explorer shows verified source for the router yet");
      expect(none).to.not.contain("The explorer shows verified source for the router");
      const some = textOf(note([row("mainnet", { event: "SourceVerified" })]));
      expect(some).to.contain("The explorer shows verified source for the router: the SourceVerified row above links to its page");
      expect(some).to.not.contain("No row says");
      // A testnet row is not mainnet proof.
      expect(textOf(note([row("testnet", { event: "SourceVerified" })]))).to.contain("No row says the explorer shows verified source for the router yet");
    });

    it("says nothing about the explorer verifying the vault without a record, and says what anyone can run, whatever the rows hold", () => {
      for (const rows of [[], [row("mainnet", { event: "Deployed" })], [row("mainnet", { event: "SourceVerified" })]]) {
        const text = textOf(note(rows));
        expect(text).to.contain("The vault is not deployed on its own: the router's constructor creates it, so it has no deployment transaction and no SourceVerified row");
        expect(text).to.contain("No record on this site shows the explorer verifying the vault's source.");
        expect(text).to.contain("pnpm live:vaultcheck");
        expect(text).to.contain("compares its hash with the compiled AgentVault of this repository (solc 0.8.24, the optimizer on at 200 runs, the Shanghai EVM)");
        expect(text).to.contain("It is a command to run, not a recorded row");
        const paragraphs = paragraphsOf(note(rows));
        expect(paragraphs).to.have.length(2);
        for (const paragraph of paragraphs) expect(vaultVerifiedClaims(paragraph), paragraph).to.deep.equal([]);
        expect(text).to.not.match(/showed verified source for the vault/);
      }
    });

    it("with the explorer's answer on file, says what it showed, whose statement it is and when it was read, and keeps the code check", () => {
      for (const addresses of [{ router, vault }, { router, vault: vault.toLowerCase() }, { router: null, vault: null }]) {
        const node = note([], addresses, shown);
        const text = textOf(node);
        expect(text).to.contain(`QIE's explorer showed verified source for the vault at ${vault} when the explorer was read on 2026-11-26`);
        expect(text).to.contain("its answer is saved in docs/explorer/vault-record.json");
        // The address is 42 characters with nowhere to break: it is in a box that may wrap, or a phone's page scrolls sideways.
        expect(html(node)).to.contain(`<span class="address">${vault}</span>`);
        expect(text).to.contain("What anyone can check without the explorer is its code");
        expect(text).to.contain("no deployment transaction and no SourceVerified row");
        expect(text).to.not.contain("No record on this site");
        // Allowed because the explorer is named and its answer is on file; the same words without a record would be refused.
        const paragraphs = paragraphsOf(node);
        for (const paragraph of paragraphs) expect(vaultVerifiedClaims(paragraph, true), paragraph).to.deep.equal([]);
        expect(paragraphs.flatMap((p) => vaultVerifiedClaims(p))).to.not.deep.equal([]);
      }
    });

    it("says nothing of the record on a site set to another vault, or to another network", () => {
      const other = textOf(note([], { router, vault: `0x${"12".repeat(20)}` }, shown));
      const testnet = textOf(note([], { router, vault }, shown, TESTNET));
      for (const text of [other, testnet]) {
        expect(text).to.contain("No record on this site shows the explorer verifying the vault's source.");
        expect(text).to.not.contain("showed verified source");
      }
    });

    it("passes the page what the generated content holds, which is what the saved record shows", () => {
      expect(content.vault).to.deep.equal(explorerShowsVault(readFileSync(join(root, "docs", "explorer", "vault-record.json"), "utf8")));
      expect(content.vault).to.not.equal(null);
      expect(readFileSync(join(root, "apps", "web", "src", "app", "evidence", "page.tsx"), "utf8")).to.contain("shown={content.vault}");
    });

    it("links the router and the vault to the explorer's address pages when they are configured, and shows none when they are not", () => {
      const out = html(note([]));
      expect(out).to.contain(`href="https://mainnet.qie.digital/address/${router}"`);
      expect(out).to.contain(`href="https://mainnet.qie.digital/address/${vault}"`);
      expect(html(note([], { router: null, vault: null }))).to.not.contain("contract-addresses");
      expect(html(note([], { router, vault: null }))).to.not.contain(vault);
    });
  });

  const founder = { version: 1, wallets: 0 };
  it("shows counts only when they were read, and an empty state otherwise, never zero", () => {
    const notConfigured = html(h(SummaryView, { answer: { state: "not_configured", reason: "No router is configured." }, founder }));
    expect(notConfigured).to.contain("No router is configured.").and.to.contain('data-state="not_configured"');
    expect(notConfigured).to.not.contain("paid-calls");
    const unavailable = html(h(SummaryView, { answer: { state: "unavailable", reason: "The chain could not be read just now." }, founder }));
    expect(unavailable).to.contain("could not be read").and.to.not.contain("paid-calls");
    const reading = html(h(SummaryView, { answer: { state: "catching_up", reason: "Read up to block 20 of 90. Reload the page to carry on.", reached: 20, toBlock: 90 }, founder }));
    expect(reading).to.contain("Still reading the chain").and.to.contain("Read up to block 20 of 90.").and.to.contain('data-state="catching_up"');
    expect(reading).to.not.contain("paid-calls").and.to.not.contain("distinct-payers");
    expect(textOf(h(SummaryPending))).to.contain("Use by outside wallets").and.to.contain("Reading the chain");
  });

  it("shows the counts, the QUSDC paid and what was left out when they were read", () => {
    const out = html(
      h(SummaryView, {
        answer: { state: "ok", router: who, listVersion: 1, founderWallets: 2, fromBlock: 1, toBlock: 99, settledEvents: 5, excluded: 2, paidCalls: 3, distinctPayers: 2, distinctBuilders: 1, amountUnits: "3500000" },
        founder: { version: 1, wallets: 2 },
      }),
    );
    expect(out).to.contain('data-testid="paid-calls">3<');
    expect(out).to.contain('data-testid="distinct-payers">2<');
    expect(out).to.contain('data-testid="distinct-builders">1<');
    expect(out).to.contain("3.500000");
    expect(textOf(h(SummaryView, { answer: { state: "ok", router: who, listVersion: 1, founderWallets: 2, fromBlock: 1, toBlock: 99, settledEvents: 5, excluded: 2, paidCalls: 3, distinctPayers: 2, distinctBuilders: 1, amountUnits: "3500000" }, founder: { version: 1, wallets: 2 } }))).to.contain("from the project's wallets: 2");
    expect(out).to.contain("2 published wallets (list version 1)").and.to.contain("Use by outside wallets");
  });
});

describe("Web components: states with nothing configured", () => {
  const empty = readConfig({});

  it("the builder dashboard says the contracts are not configured, and is not an error page", () => {
    const out = html(withApp(h(BuilderDashboard), empty));
    expect(out).to.contain("Contracts not configured");
    expect(out).to.contain("NEXT_PUBLIC_ROUTER_ADDRESS");
    expect(out).to.not.contain("reader-error");
    expect(out).to.contain('data-testid="connect"');
  });

  it("the payer screen says the same", () => {
    const out = html(withApp(h(PayerDashboard), empty));
    expect(out).to.contain("Contracts not configured");
  });

  it("names the network and says whether the funds are real, before anything is connected", () => {
    expect(textOf(withApp(h(WalletBar), empty))).to.contain("QIE mainnet · chain 1990 · real funds");
    const local = readConfig({ NEXT_PUBLIC_RPC_URL: "http://127.0.0.1:8545" });
    expect(textOf(withApp(h(WalletBar), local))).to.contain("no real funds");
  });

  it("shows the permanent simulation banner", () => {
    expect(textOf(h(SimulationBanner))).to.contain("Simulated — no real funds, no chain");
  });
});

describe("Web components: the risk result", () => {
  const risk = {
    address: who,
    isContract: true,
    codeSizeBytes: 100,
    token: { name: "QUSDC", symbol: "QUSDC", decimals: 6 },
    functionsFound: {},
    accessControl: { present: true, roles: [{ id: hash("1"), name: "VAULT_ROLE", adminRoleName: "DEFAULT_ADMIN_ROLE", holders: [{ address: "0xdC20F1fee9e03184ddabcCe96F01E3c570E43D45", kind: "contract" as const }] }], holdersSource: "explorer-logs" as const },
    burn: { canBurnNow: [{ address: "0xdC20F1fee9e03184ddabcCe96F01E3c570E43D45", kind: "contract", roles: ["VAULT_ROLE"], via: "VAULT_ROLE" }], viaRoleAdmin: [] },
    mint: { canMintNow: [], viaRoleAdmin: [] },
    flags: [{ severity: "high" as const, code: "burn", text: "A contract can burn a holder's balance." }],
    limits: ["It cannot see off-chain controls."],
    disclaimer: "Read-only checks, not a security review.",
  };

  it("shows the flags, the roles, who can burn and what the check cannot see", () => {
    const out = html(h(RiskResult, { risk: risk as never }));
    expect(out).to.contain("QUSDC").and.to.contain("A contract can burn a holder&#x27;s balance.");
    expect(out).to.contain("VAULT_ROLE").and.to.contain("0xdC20F1fee9e03184ddabcCe96F01E3c570E43D45");
    expect(out).to.contain("What this check cannot see").and.to.contain("not a security review");
  });

  it("never calls a token with no flags safe", () => {
    const out = textOf(h(RiskResult, { risk: { ...risk, flags: [], burn: { canBurnNow: [], viaRoleAdmin: [] }, accessControl: { present: false, roles: [], holdersSource: "not-applicable" } } as never }));
    expect(out).to.contain("not a clean bill of health");
    expect(out).to.not.match(/\bsafe\b/i);
  });
});

describe("Web components: the footer", () => {
  const contracts = { router: `0x${"11".repeat(20)}`, vault: `0x${"22".repeat(20)}`, network: { ...MAINNET, label: "QIE mainnet" } };

  it("holds the links that are not primary pages, and no GitHub link unless the repository address is set", () => {
    const without = html(h(Footer, { repoUrl: null }));
    expect(without).to.not.contain("github.com");
    expect(FOOTER_LINKS.map(([href, label]) => [label, href])).to.deep.equal([["Wallet", "/wallet"], ["Status", "/status"], ["Privacy", "/privacy"], ["Terms", "/terms"], ["Security", "/security"]]);
    const card = without.slice(without.indexOf('class="footer-card"'));
    expect([...card.matchAll(/href="(\/[^"]*)"/g)].map((m) => m[1])).to.deep.equal(["/", "/wallet", "/status", "/privacy", "/terms", "/security"]);
    expect(textOf(h(Footer, { repoUrl: null }))).to.contain(EVENT_LINE);
    expect(EVENT_LINE).to.equal("Built for QIE Hackathon 3.0");
    const withRepo = html(h(Footer, { repoUrl: "https://github.com/x/y" }));
    expect(withRepo).to.contain('href="https://github.com/x/y"').and.to.contain('rel="noopener noreferrer"');
    // The footer links the product demo on YouTube, whether or not the repository address is set, as an outside link.
    expect(DEMO_VIDEO_URL).to.equal("https://www.youtube.com/watch?v=zvELVn8rNxU");
    for (const out of [without, withRepo]) expect(out).to.contain(`<a href="${DEMO_VIDEO_URL}" rel="noopener noreferrer" target="_blank">Demo video</a>`);
  });

  it("asks for one paid call above the card, with one button", () => {
    const out = html(h(Footer, { repoUrl: null }));
    const cta = out.slice(out.indexOf('class="cta"'), out.indexOf('class="footer-card"'));
    expect(textOf(h(Footer, { repoUrl: null }))).to.contain("Let agents pay for your tools.").and.to.contain("Try one real paid call with your own wallet.");
    expect(cta.match(/<a /g) ?? []).to.have.length(1);
    expect(cta).to.contain('href="/demo"').and.to.contain("btn-arrow");
  });

  it("names the network the two contract addresses belong to, as the site is set, and shows nothing without them", () => {
    const set = textOf(h(Footer, { repoUrl: null, contracts }));
    expect(set).to.contain("QIE mainnet · chain 1990").and.to.contain("Router").and.to.contain("Vault");
    const local = textOf(h(Footer, { repoUrl: null, contracts: { ...contracts, network: { ...MAINNET, chainId: 31337, label: "a local test chain" } } }));
    expect(local).to.contain("a local test chain · chain 31337").and.to.not.contain("chain 1990");
    expect(html(h(Footer, { repoUrl: null, contracts: { ...contracts, router: null, vault: null } }))).to.not.contain("footer-contracts");
    // The layout takes the network from the site's configuration, not from a constant.
    expect(readFileSync(join(root, "apps", "web", "src", "app", "layout.tsx"), "utf8")).to.contain("network: config.network");
  });

  it("says nothing about the year, the licence, who wrote the code or the scheme, and nothing about NEAR or Veylo", () => {
    const out = textOf(h(Footer, { repoUrl: null, contracts }));
    expect(out).to.not.match(/©|\bMIT\b|Claude|Anthropic|x402|independent scheme|\bNEAR\b|Veylo/i);
  });

  it("keeps the comparison with x402 in the spec, and the whole of QUSDC's risk and the other limits on the security page", () => {
    expect(readFileSync(join(root, "docs", "SPEC.md"), "utf8")).to.contain("It is not an official x402 scheme.");
    const security = textOf(h(SecurityView, { sessionCapUnits: 1_000_000, networkLabel: "QIE mainnet", depth: undefined }));
    expect(security).to.not.contain("x402");
    for (const part of [QUSDC_FINDING.heading, QUSDC_FINDING.body, ...QUSDC_FINDING.facts.flat(), QUSDC_FINDING.tested, QUSDC_FINDING.advice, ...QUSDC_FINDING.others]) {
      expect(security.replace(/\s+/g, " "), part).to.contain(part);
    }
    // The two role holders, as the risks document has them too.
    const risks = readFileSync(join(root, "docs", "RISKS.md"), "utf8");
    for (const address of ["0xdC20F1fee9e03184ddabcCe96F01E3c570E43D45", "0xe1acec6312eb701D4A14De700CCec8DeE17a8D28"]) {
      expect(security).to.contain(address);
      expect(risks).to.contain(address);
    }
  });
});

describe("Web: the builder's snippet compiles", () => {
  const snippet = join(root, "apps", "web", "snippets", "wrap-tool.ts");

  it("type-checks against the SDK with the repository's own compiler settings", () => {
    const config = ts.readConfigFile(join(root, "tsconfig.json"), ts.sys.readFile);
    const parsed = ts.parseJsonConfigFileContent(config.config, ts.sys, root);
    const program = ts.createProgram({
      rootNames: [snippet],
      options: { ...parsed.options, noEmit: true, module: ts.ModuleKind.Node16, moduleResolution: ts.ModuleResolutionKind.Node16, target: ts.ScriptTarget.ES2022, types: ["node"] },
    });
    const errors = ts.getPreEmitDiagnostics(program).filter((d) => d.category === ts.DiagnosticCategory.Error && d.file?.fileName.replace(/\\/g, "/").endsWith("wrap-tool.ts"));
    expect(errors.map((d) => ts.flattenDiagnosticMessageText(d.messageText, "\n"))).to.deep.equal([]);
  });

  it("uses the same SDK calls as the example paid tools", () => {
    const text = readFileSync(snippet, "utf8");
    const example = readFileSync(join(root, "examples", "paid-tools", "src", "server.ts"), "utf8") + readFileSync(join(root, "examples", "paid-tools", "src", "cli.ts"), "utf8");
    for (const call of ["createPaywall", "registerPaidTool"]) {
      expect(text, call).to.contain(call);
      expect(example, call).to.contain(call);
    }
    expect(text).to.contain("price:").and.to.contain("payee:");
  });

  it("reaches the page unchanged, from the generated content", () => {
    const generated = JSON.parse(readFileSync(join(root, "apps", "web", "src", "generated", "content.json"), "utf8")) as { snippets: { wrapTool: string } };
    expect(generated.snippets.wrapTool).to.equal(readFileSync(snippet, "utf8"));
  });
});
