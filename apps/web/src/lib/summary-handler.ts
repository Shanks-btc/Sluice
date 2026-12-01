// The Evidence page's paid-call counts: the same logic as `pnpm evidence:summary`, run on the server against the configured router.
// It counts Settled events, leaves out the founder wallets on the published list, and reports distinct payers and builders.
//
// Honesty rules: with no router configured it says so and shows no numbers; if the chain cannot be read it says that, and never
// shows zero in its place; while history is still being read it says how far it has got, and shows no number for part of it.
// Read-only: eth_blockNumber and eth_getLogs only.
import { parseFounderList, summarize, summaryRpc } from "../../../../src/summary";
import type { FounderList, Summary } from "../../../../src/summary";
import { parseWebUrl } from "./config";
import type { AppConfig } from "./config";
import { memoryStore, scanFromCheckpoint } from "./scan-checkpoint";
import type { CheckpointStore } from "./scan-checkpoint";

export type SummaryAnswer =
  | { state: "not_configured"; reason: string }
  | { state: "unavailable"; reason: string }
  /** History is longer than one request reads, and not all of it is saved yet. The next request carries on. */
  | { state: "catching_up"; reason: string; reached: number; toBlock: number }
  | {
      state: "ok";
      router: string;
      listVersion: number;
      founderWallets: number;
      fromBlock: number;
      toBlock: number;
      settledEvents: number;
      excluded: number;
      paidCalls: number;
      distinctPayers: number;
      distinctBuilders: number;
      amountUnits: string;
    };

export type SummaryDeps = {
  config: AppConfig;
  founderListRaw: unknown;
  rpcUrl?: string;
  fromBlock?: number | null;
  fetchImpl?: typeof fetch;
  /** Where the scan's finished pieces are saved. Left out, nothing outlasts the call. */
  store?: CheckpointStore;
  /** How long one request starts new reads for, and the clock it is measured by. */
  budgetMs?: number;
  now?: () => number;
};

export async function computeSummary(deps: SummaryDeps): Promise<SummaryAnswer> {
  const { config } = deps;
  if (!config.router) return { state: "not_configured", reason: "No router is configured, so there is nothing to count." };
  const from = deps.fromBlock ?? config.fromBlock;
  if (from === null || from === undefined) {
    return { state: "not_configured", reason: "The block the router was deployed at is not set, so the count cannot say where to start." };
  }
  let list: FounderList;
  try {
    list = parseFounderList(deps.founderListRaw);
  } catch {
    return { state: "unavailable", reason: "The project's wallet list could not be read, so no count is shown." };
  }
  const rpc = summaryRpc(deps.rpcUrl ?? config.rpcUrl, deps.fetchImpl);
  try {
    const scan = await scanFromCheckpoint({ rpc, router: config.router, chainId: config.chainId, fromBlock: from, store: deps.store ?? memoryStore(), budgetMs: deps.budgetMs, now: deps.now });
    if (!scan.complete) {
      const block = (n: number) => n.toLocaleString("en-US");
      return { state: "catching_up", reason: `Read up to block ${block(scan.reached)} of ${block(scan.toBlock)}. Reload the page to carry on.`, reached: scan.reached, toBlock: scan.toBlock };
    }
    // The wallet list is applied here, to the saved payments as to the new ones, so a changed list changes the count at once.
    const s: Summary = summarize(scan.events, list);
    return {
      state: "ok",
      router: config.router,
      listVersion: s.listVersion,
      founderWallets: s.founderWallets,
      fromBlock: from,
      toBlock: scan.toBlock,
      settledEvents: s.settledEvents,
      excluded: s.excluded,
      paidCalls: s.paidCalls,
      distinctPayers: s.distinctPayers,
      distinctBuilders: s.distinctBuilders,
      amountUnits: s.amountUnits.toString(),
    };
  } catch {
    return { state: "unavailable", reason: "The chain could not be read just now, so no count is shown." };
  }
}

/** Keeps an answer for a short while so every visitor does not trigger a scan. A failed answer, or one `keep` refuses, is not kept. */
export function cached<T>(ttlMs: number, now: () => number = Date.now, keep: (answer: T) => boolean = () => true): (load: () => Promise<T>) => Promise<T> {
  let value: { at: number; data: Promise<T> } | undefined;
  return (load) => {
    if (value && now() - value.at < ttlMs) return value.data;
    const data = load();
    value = { at: now(), data };
    const drop = () => {
      if (value?.data === data) value = undefined;
    };
    data.then((answer) => {
      if (!keep(answer)) drop();
    }, drop);
    return data;
  };
}

export const safeRpcUrl = (text: string | undefined): string | undefined => parseWebUrl(text)?.toString();
