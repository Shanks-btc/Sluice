// The saved checkpoint behind the Evidence page's paid-call counts. The node here is a stand-in that answers the two read-only calls
// from a list of payments, and records which blocks it was asked for, so a history of millions of blocks costs nothing to test.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect } from "chai";
import { Interface, Wallet } from "ethers";
import { readConfig } from "../../../apps/web/src/lib/config";
import { CONFIRMATIONS, PIECE_BLOCKS, memoryStore } from "../../../apps/web/src/lib/scan-checkpoint";
import type { Piece } from "../../../apps/web/src/lib/scan-checkpoint";
import { cached, computeSummary } from "../../../apps/web/src/lib/summary-handler";
import type { SummaryAnswer, SummaryDeps } from "../../../apps/web/src/lib/summary-handler";

const root = join(__dirname, "..", "..", "..");
const FROM = 1_000;
const iface = new Interface(["event Settled(address indexed payer, address indexed payee, bytes32 indexed toolId, uint256 amount, uint256 fee, bytes32 nonce, address signer)"]);
const [payer, builder, other, router, secondRouter] = Array.from({ length: 5 }, () => Wallet.createRandom().address) as [string, string, string, string, string];

type Paid = { block: number; payer: string; payee: string; amount: bigint };
const paid = (block: number, from = payer, to = builder, amount = 1_000_000n): Paid => ({ block, payer: from, payee: to, amount });

function node(head: number, payments: Paid[]) {
  const state = { head, payments, asked: [] as Array<[number, number]>, brokenBlock: null as number | null, onRead: () => undefined as void };
  const reply = (body: object) => new Response(JSON.stringify({ jsonrpc: "2.0", id: 1, ...body }));
  const fetchImpl = (async (_url: unknown, init: { body: string }) => {
    const { method, params } = JSON.parse(init.body) as { method: string; params: Array<{ fromBlock: string; toBlock: string }> };
    if (method === "eth_blockNumber") return reply({ result: `0x${state.head.toString(16)}` });
    // The assertion runs only when the node is asked for something it does not answer. A count makes about a thousand of these requests,
    // and hardhat-chai-matchers loads a module on every `equal` it checks (each load probing the disk through tsconfig-paths), which cost
    // about 8 ms a request, so checking every request made one count take 8 s instead of well under one.
    if (method !== "eth_getLogs") expect(method).to.equal("eth_getLogs");
    const [from, to] = [Number(BigInt(params[0]!.fromBlock)), Number(BigInt(params[0]!.toBlock))];
    state.asked.push([from, to]);
    state.onRead();
    if (state.brokenBlock !== null && from <= state.brokenBlock && state.brokenBlock <= to) return reply({ error: { message: "refused" } });
    return reply({
      result: state.payments
        .filter((p) => p.block >= from && p.block <= to)
        .map((p) => ({
          ...iface.encodeEventLog("Settled", [p.payer, p.payee, `0x${"11".repeat(32)}`, p.amount, 0n, `0x${"22".repeat(32)}`, p.payer]),
          blockNumber: `0x${p.block.toString(16)}`,
          transactionHash: `0x${"33".repeat(32)}`,
        })),
    });
  }) as unknown as typeof fetch;
  return { state, fetchImpl };
}

const config = (over: Record<string, string> = {}) =>
  readConfig({ NEXT_PUBLIC_ROUTER_ADDRESS: router, NEXT_PUBLIC_VAULT_ADDRESS: other, NEXT_PUBLIC_FROM_BLOCK: String(FROM), ...over });
const list = (wallets: Array<{ address: string; label: string }> = []) => ({ version: 1, updated: "2026-12-01", description: "test list", wallets, history: [{ version: 1, date: "2026-12-01", note: "test" }] });
const count = (n: ReturnType<typeof node>, saved: Map<string, Piece>, over: Partial<SummaryDeps> = {}) =>
  computeSummary({ config: config(), founderListRaw: list(), rpcUrl: "https://node.example/", fetchImpl: n.fetchImpl, store: memoryStore(saved), ...over });
const ok = (a: SummaryAnswer) => {
  if (a.state !== "ok") throw new Error(`expected counts, not ${a.state}: ${a.reason}`);
  return a;
};
const pieceOf = (saved: Map<string, Piece>, index: number) => [...saved.keys()].find((k) => k.endsWith(`/${PIECE_BLOCKS}/${index}`));

describe("Web evidence counts: the saved checkpoint", function () {
  this.timeout(30_000);
  // 2,000,000 blocks: five times what one page used to give up at.
  const HEAD = FROM + 2_000_000;
  const history = () => [paid(FROM + 5), paid(FROM + 1_234_567, other), paid(HEAD, payer, other, 2_000_000n)];
  const WHOLE = 99; // the whole pieces that end far enough behind HEAD
  const TAIL = FROM + WHOLE * PIECE_BLOCKS;

  it("counts a history far longer than 400,000 blocks, reading every block from the router's first to the newest", async () => {
    const n = node(HEAD, history());
    const a = ok(await count(n, new Map()));
    expect([a.paidCalls, a.settledEvents, a.distinctPayers, a.distinctBuilders, a.amountUnits]).to.deep.equal([3, 3, 2, 2, "4000000"]);
    expect([a.fromBlock, a.toBlock]).to.deep.equal([FROM, HEAD]);
    // Every block is read once, with no gap and no overlap. The ranges are checked in a loop and the result is asserted once, for the
    // same reason as in the stand-in node: a chai check on each of a thousand ranges cost as much as the count itself.
    let next = FROM;
    const breaks: Array<{ expected: number; started: number }> = [];
    for (const [from, to] of [...n.state.asked].sort((x, y) => x[0] - y[0])) {
      if (from !== next) breaks.push({ expected: next, started: from });
      next = to + 1;
    }
    expect(breaks, "ranges that did not start where the one before ended").to.deep.equal([]);
    expect(next).to.equal(HEAD + 1);
  });

  it("reads a saved piece once: the next count reads only the newest blocks", async () => {
    const saved = new Map<string, Piece>();
    const n = node(HEAD, history());
    const first = ok(await count(n, saved));
    expect(saved.size).to.equal(WHOLE);
    n.state.asked.length = 0;
    expect(ok(await count(n, saved))).to.deep.equal(first);
    expect(Math.min(...n.state.asked.map((r) => r[0]))).to.equal(TAIL);
  });

  it("carries on from what was saved after a restart, and counts what has happened since", async () => {
    const saved = new Map<string, Piece>();
    ok(await count(node(HEAD, history()), saved));
    // A new node client, a new store over the same saved pieces: all that a restarted server keeps.
    const later = node(HEAD + 100_000, [...history(), paid(HEAD + 90_000, other)]);
    const a = ok(await count(later, saved));
    expect([a.paidCalls, a.toBlock]).to.deep.equal([4, HEAD + 100_000]);
    expect(Math.min(...later.state.asked.map((r) => r[0]))).to.equal(TAIL);
  });

  it("stops starting reads when its time is up, shows no number, gets further on every visit and ends with the whole count", async () => {
    const saved = new Map<string, Piece>();
    const n = node(FROM + 600_000, [paid(FROM + 5), paid(FROM + 590_000, other)]);
    let clock = 0;
    n.state.onRead = () => void (clock += 1_000);
    const reached: number[] = [];
    let answer = await count(n, saved, { now: () => clock, budgetMs: 25_000 });
    while (answer.state === "catching_up" && reached.length < 20) {
      expect(JSON.stringify(answer)).to.not.match(/paidCalls|distinctPayers/);
      expect(answer.reason).to.contain(`block ${answer.reached.toLocaleString("en-US")} of ${(FROM + 600_000).toLocaleString("en-US")}`);
      reached.push(answer.reached);
      answer = await count(n, saved, { now: () => clock, budgetMs: 25_000 });
    }
    expect(reached.length).to.be.within(2, 19);
    for (let i = 1; i < reached.length; i++) expect(reached[i]).to.be.greaterThan(reached[i - 1]!);
    expect(ok(answer).paidCalls).to.equal(2);
  });

  it("saves nothing from a read that failed, shows no number, and reads that piece again", async () => {
    const saved = new Map<string, Piece>();
    const n = node(HEAD, [paid(FROM + 30_000)]);
    n.state.brokenBlock = FROM + 30_000;
    const failed = await count(n, saved);
    expect(failed.state).to.equal("unavailable");
    expect(JSON.stringify(failed)).to.not.contain("paidCalls");
    expect(pieceOf(saved, 1)).to.equal(undefined);
    n.state.brokenBlock = null;
    expect(ok(await count(n, saved)).paidCalls).to.equal(1);
    expect(pieceOf(saved, 1)).to.not.equal(undefined);
  });

  it(`saves a piece only once ${CONFIRMATIONS} blocks have followed it, and reads newer blocks fresh each time`, async () => {
    const saved = new Map<string, Piece>();
    const end = FROM + PIECE_BLOCKS - 1;
    const n = node(end + CONFIRMATIONS - 1, []);
    expect(ok(await count(n, saved)).paidCalls).to.equal(0);
    expect(saved.size).to.equal(0);
    // A payment that appears in a block already read once is still counted.
    n.state.payments.push(paid(end));
    expect(ok(await count(n, saved)).paidCalls).to.equal(1);
    n.state.head = end + CONFIRMATIONS;
    expect(ok(await count(n, saved)).paidCalls).to.equal(1);
    expect(saved.size).to.equal(1);
  });

  it("never reads another router's, chain's or starting block's pieces", async () => {
    const saved = new Map<string, Piece>();
    ok(await count(node(HEAD, history()), saved));
    const changes: Array<Record<string, string>> = [{ NEXT_PUBLIC_ROUTER_ADDRESS: secondRouter }, { NEXT_PUBLIC_CHAIN_ID: "1983" }, { NEXT_PUBLIC_FROM_BLOCK: String(FROM + 1) }];
    for (const over of changes) {
      const n = node(HEAD, []);
      expect(ok(await count(n, saved, { config: config(over) })).paidCalls, JSON.stringify(over)).to.equal(0);
      expect(Math.min(...n.state.asked.map((r) => r[0])), JSON.stringify(over)).to.be.at.most(FROM + 1);
    }
  });

  it("applies today's wallet list to the saved pieces, without reading them again", async () => {
    const saved = new Map<string, Piece>();
    const n = node(HEAD, history());
    ok(await count(n, saved));
    n.state.asked.length = 0;
    const a = ok(await count(n, saved, { founderListRaw: list([{ address: other, label: "test" }]) }));
    expect([a.paidCalls, a.excluded]).to.deep.equal([1, 2]);
    expect(Math.min(...n.state.asked.map((r) => r[0]))).to.equal(TAIL);
  });

  it("does not hold on to an answer that is still reading, so the next visit carries on", async () => {
    let calls = 0;
    const once = cached<string>(60_000, () => 0, (answer) => answer !== "reading");
    const load = async () => (++calls === 1 ? "reading" : "done");
    expect(await once(load)).to.equal("reading");
    expect(await once(load)).to.equal("done");
    expect(await once(load)).to.equal("done");
    expect(calls).to.equal(2);
  });

  it("is what the evidence page runs: pieces saved in Next's data cache, and no wait for the rest of the page", () => {
    const read = (path: string) => readFileSync(join(root, "apps", "web", "src", ...path.split("/")), "utf8");
    const page = read("app/evidence/page.tsx");
    expect(page).to.contain("store: dataCacheStore(").and.to.contain('answer.state !== "catching_up"').and.to.contain("<Suspense fallback={<SummaryPending />}>");
    expect(read("lib/summary-store.ts")).to.contain("unstable_cache(read, [").and.to.contain("{ revalidate: false }").and.to.contain('isLocalUrl(rpcUrl) ? thisRun : "chain"');
  });
});
