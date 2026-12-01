// The evidence file as tables, and the paid-call counts. Rows come from docs/EVIDENCE.md; a mainnet row links to the explorer, a
// footnote under the rows says whose wallets they are, and every table says how to check it again. The counts are shown only when they were actually read from the chain: a missing router or an
// unreachable node is said in words, and is never shown as zero.
import type { EvidenceRow } from "../../../../src/evidence";
import { evidenceStats } from "../lib/evidence-stats";
import { formatUsdc } from "../lib/format";
import { MAINNET, explorerAddressUrl } from "../lib/networks";
import { countOwn, ownFootnote } from "../lib/own-rows";
import type { NetworkInfo } from "../lib/networks";
import type { SummaryAnswer } from "../lib/summary-handler";
import { EvidenceRows } from "./evidence-rows";
import { EmptyState } from "./ui/empty-state";
import { Skeleton } from "./ui/skeleton";
import { StatTile } from "./ui/stat-tile";

export const RECHECK_COMMAND = "pnpm evidence:check";
export const SUMMARY_COMMAND = "pnpm evidence:summary";
export const VAULT_COMMAND = "pnpm live:vaultcheck";

/**
 * What the evidence says about the two contracts' source, and what it cannot say. The router's source is said to be verified on the
 * explorer only when a mainnet SourceVerified row is in the evidence file. The vault is created by the router's constructor, so it has
 * no such row. What the explorer showed for it is said only when the recorded answer is on file (`shown`) and is about the vault this
 * site is set to, with the date it was read. Either way the code check that needs no explorer is what is offered.
 */
export function ContractsNote({ rows, router, vault, network, shown }: { rows: readonly EvidenceRow[]; router: string | null; vault: string | null; network: NetworkInfo; shown: { vault: string; readAt: string } | null }) {
  const routerVerified = rows.some((r) => r.network === "mainnet" && r.event === "SourceVerified");
  const vaultShown = shown !== null && network.chainId === MAINNET.chainId && (vault === null || vault.toLowerCase() === shown.vault.toLowerCase()) ? shown : null;
  const routerUrl = router ? explorerAddressUrl(router, network) : undefined;
  const vaultUrl = vault ? explorerAddressUrl(vault, network) : undefined;
  const link = (address: string, url: string | undefined) => (url ? <a className="link" href={url} rel="noopener noreferrer" target="_blank">{address}</a> : address);
  return (
    <section className="stack" aria-labelledby="contracts-title" data-testid="evidence-contracts">
      <h2 id="contracts-title" className="h-section">The router and the vault</h2>
      <details className="disclosure check-contracts">
        <summary>How to check the contracts</summary>
        <div className="stack">
      <p data-testid="router-source">
        {routerVerified
          ? "The explorer shows verified source for the router: the SourceVerified row above links to its page. Compare that source with this repository's yourself."
          : "No row says the explorer shows verified source for the router yet. A SourceVerified row is added only after the recorder has asked the explorer."}
      </p>
      <p data-testid="vault-source">
        The vault is not deployed on its own: the router&apos;s constructor creates it, so it has no deployment transaction and no SourceVerified row.{" "}
        {vaultShown ? (
          <>
            QIE&apos;s explorer showed verified source for the vault at <span className="address">{vaultShown.vault}</span> when the explorer was read on {vaultShown.readAt.slice(0, 10)}; its answer is saved in <span className="address">docs/explorer/vault-record.json</span>, and the vault&apos;s page on the explorer is where to look now.
          </>
        ) : (
          "No record on this site shows the explorer verifying the vault's source."
        )}{" "}
        What anyone can check without the explorer is its code: <code>{VAULT_COMMAND}</code> reads the vault&apos;s address from the router, reads the code at that address, and compares its hash with the compiled AgentVault of this repository (solc 0.8.24, the optimizer on at 200 runs, the Shanghai EVM), and prints those settings so the build can be repeated. It is a command to run, not a recorded row.
      </p>
        </div>
      </details>
      {router || vault ? (
        <dl className="facts" data-testid="contract-addresses">
          {router ? <div><dt>Router</dt><dd className="mono">{link(router, routerUrl)}</dd></div> : null}
          {vault ? <div><dt>Vault</dt><dd className="mono">{link(vault, vaultUrl)}</dd></div> : null}
        </dl>
      ) : null}
    </section>
  );
}

/** The page's figures, counted from the mainnet rows. */
export function EvidenceTiles({ rows, own }: { rows: readonly EvidenceRow[]; own: readonly string[] }) {
  const stats = evidenceStats(rows, own);
  return (
    <div className="stats" data-testid="evidence-tiles">
      <StatTile label="Mainnet transactions" value={stats.transactions} note={`Different transactions behind ${stats.mainnet} verified records.`} testid="tile-transactions" />
      <StatTile label="Settlement transactions" value={stats.settlementTxs} note="Transactions that show a payment settled." testid="tile-settlements" />
      <StatTile label="Outside payers" value={stats.outsidePayers} note="Payers other than the project's own wallets." testid="tile-outside-payers" />
    </div>
  );
}

/** One network's rows. `own` is the addresses of the project's own wallets, for the footnote under them. */
export function EvidenceTable({ network, rows, own }: { network: "mainnet" | "testnet"; rows: readonly EvidenceRow[]; own: readonly string[] }) {
  const mine = rows.filter((r) => r.network === network);
  const title = network === "mainnet" ? "Mainnet (chain 1990)" : "Testnet (chain 1983)";
  const footnote = ownFootnote(mine.length, countOwn(mine, own));
  return (
    <section className="stack" aria-labelledby={`ev-${network}`} data-testid={`evidence-${network}`}>
      <h2 id={`ev-${network}`} className="h-section">{title}</h2>
      {mine.length === 0 ? (
        <EmptyState title="No verified rows" icon="document" testid={`evidence-${network}-empty`}>
          <p>No transaction is recorded here yet.</p>
        </EmptyState>
      ) : (
        <EvidenceRows network={network} rows={mine} />
      )}
      {footnote ? (
        <p className="muted" data-testid={`evidence-${network}-own`}>
          {footnote}
        </p>
      ) : null}
      <p className="muted">
        Recheck with <code>{RECHECK_COMMAND}</code>: read-only calls that fail if anything differs.
      </p>
    </section>
  );
}

const SUMMARY_TITLE = "Use by outside wallets";

/** The counts' place while the chain is being read. */
export function SummaryPending() {
  return (
    <section className="stack" aria-labelledby="summary-title" data-testid="evidence-summary-pending">
      <h2 id="summary-title" className="h-section">{SUMMARY_TITLE}</h2>
      <Skeleton text="Reading the chain…" lines={3} />
    </section>
  );
}

const EMPTY_TITLES = { not_configured: "No counts to show", unavailable: "The counts could not be read", catching_up: "Still reading the chain" } as const;

export function SummaryView({ answer, founder }: { answer: SummaryAnswer; founder: { version: number; wallets: number } }) {
  return (
    <section className="stack" aria-labelledby="summary-title" data-testid="evidence-summary">
      <h2 id="summary-title" className="h-section">{SUMMARY_TITLE}</h2>
      <p className="muted">
        Settled payments read from the chain, without the project&apos;s {founder.wallets} published wallet{founder.wallets === 1 ? "" : "s"} (list version {founder.version}).
      </p>
      <p className="muted">
        <code>{SUMMARY_COMMAND}</code> prints the same count.
      </p>
      {answer.state === "ok" ? (
        <>
          <div className="stats">
            <StatTile label="Paid calls counted" value={answer.paidCalls} testid="paid-calls" />
            <StatTile label="Distinct payers" value={answer.distinctPayers} testid="distinct-payers" />
            <StatTile label="Distinct builders" value={answer.distinctBuilders} testid="distinct-builders" />
            <StatTile label="QUSDC paid" value={formatUsdc(BigInt(answer.amountUnits))} />
          </div>
          <p className="muted">
            Blocks {answer.fromBlock.toLocaleString("en-US")} to {answer.toBlock.toLocaleString("en-US")} on router <span className="address">{answer.router}</span>. Settled events found: {answer.settledEvents}; from the project&apos;s wallets: {answer.excluded}.
          </p>
        </>
      ) : (
        <EmptyState title={EMPTY_TITLES[answer.state]} icon="help" testid="summary-empty" state={answer.state}>
          <p>{answer.reason}</p>
        </EmptyState>
      )}
    </section>
  );
}
