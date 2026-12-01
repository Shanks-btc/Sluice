// The figures the pages show about the evidence file, counted from its rows and nowhere else. A row says that a transaction happened; these
// counts say no more than that, and keep the project's own wallets (the published list) apart from anyone else's.
import type { EvidenceRow } from "../../../../src/evidence";
import { countOwn } from "./own-rows";

export type EvidenceStats = {
  /** Mainnet rows, and how many of them name one of the project's own wallets. */
  mainnet: number;
  ownMainnet: number;
  /** Different transactions among all mainnet rows, and among the `Settled` ones: one transaction may have a row for each claim it shows. */
  transactions: number;
  settlementTxs: number;
  /** Different addresses in the Who column of mainnet `Settled` rows that are not on the project's list. */
  outsidePayers: number;
  /** Whether a mainnet row shows the contracts' deployment, and whether one shows a payment settled. */
  deployed: boolean;
  settled: boolean;
};

export function evidenceStats(rows: readonly EvidenceRow[], own: readonly string[]): EvidenceStats {
  const mainnet = rows.filter((r) => r.network === "mainnet");
  const settled = mainnet.filter((r) => r.event === "Settled");
  const mine = new Set(own.map((a) => a.toLowerCase()));
  return {
    mainnet: mainnet.length,
    ownMainnet: countOwn(mainnet, own),
    transactions: new Set(mainnet.map((r) => r.hash.toLowerCase())).size,
    settlementTxs: new Set(settled.map((r) => r.hash.toLowerCase())).size,
    outsidePayers: new Set(settled.map((r) => r.who.toLowerCase()).filter((who) => !mine.has(who))).size,
    deployed: mainnet.some((r) => r.event === "Deployed"),
    settled: settled.length > 0,
  };
}

/** The line under the landing page's buttons: how many different mainnet transactions the file records. Nothing when it records none. */
export const transactionsLine = (transactions: number): string => (transactions === 0 ? "" : `${transactions} verified mainnet transaction${transactions === 1 ? "" : "s"} on QIE.`);

/**
 * What the landing page's label may say about mainnet: "Deployed" only when a mainnet row shows the deployment, in the same words as
 * the contracts' status badge. A row shows that a transaction happened, so no label says that anything is running.
 */
export const heroLabel = (stats: Pick<EvidenceStats, "deployed">, chainId: number): string =>
  stats.deployed ? `Deployed on QIE mainnet · chain ${chainId}` : `Built for QIE mainnet · chain ${chainId}`;

/**
 * A row's claim in two parts: its type, like "paid-call-settlement", and what the recorder added after it in brackets, like the tool's name.
 * A row of the older format has no claim, and goes by its event.
 */
export function claimParts(row: Pick<EvidenceRow, "claim" | "event">): { type: string; detail: string } {
  const claim = row.claim ?? row.event;
  const m = /^(.*?)\s*\((.*)\)$/.exec(claim);
  return m ? { type: m[1] as string, detail: m[2] as string } : { type: claim, detail: "" };
}

/** The claim types among rows, in the order they first appear, with how many rows each has. */
export function claimTypes(rows: ReadonlyArray<Pick<EvidenceRow, "claim" | "event">>): Array<{ type: string; count: number }> {
  const counts = new Map<string, number>();
  for (const r of rows) {
    const { type } = claimParts(r);
    counts.set(type, (counts.get(type) ?? 0) + 1);
  }
  return [...counts].map(([type, count]) => ({ type, count }));
}
