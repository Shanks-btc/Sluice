// The landing page's figures, in two groups that say where they come from: counted from the rows of the evidence file, and counted from the
// router's events on the chain, leaving out the founder wallets. A figure that was not read is never shown as zero.
import { loadConfigFromProcess } from "../../lib/config";
import { content } from "../../lib/content";
import { evidenceStats } from "../../lib/evidence-stats";
import { ownRowsPhrase } from "../../lib/own-rows";
import { readSummaryForGlance } from "../../lib/summary-server";
import { EmptyState } from "../ui/empty-state";
import { Skeleton } from "../ui/skeleton";
import { StatTile } from "../ui/stat-tile";

export function RecordedCounts() {
  const stats = evidenceStats(content.evidence.rows, content.ownAddresses);
  return (
    <div className="proof-group" data-testid="proof-recorded">
      <h3 className="proof-group-title">Recorded in the evidence file</h3>
      <div className="stats">
        <StatTile label="Mainnet rows" value={stats.mainnet} note={`Verified rows${ownRowsPhrase(stats.mainnet, stats.ownMainnet)}.`} testid="recorded-rows" />
        <StatTile label="Settlement transactions" value={stats.settlementTxs} note="Different transactions that show a payment settled." testid="recorded-settlements" />
        <StatTile label="Outside payers" value={stats.outsidePayers} note="Payers in those rows that are not on the founder list." testid="recorded-outside-payers" />
      </div>
    </div>
  );
}

/** The group's name says which network is counted: a site set to a local node counts that node's events, not QIE's. */
const chainTitle = (): string => `Counted from the chain (${loadConfigFromProcess().network.label}), outside wallets only`;

export function ChainCountsPending() {
  return (
    <div className="proof-group">
      <h3 className="proof-group-title">{chainTitle()}</h3>
      <div className="card card-solid">
        <Skeleton text="Counting the router's events…" lines={2} />
      </div>
    </div>
  );
}

export async function ChainCounts() {
  const answer = await readSummaryForGlance();
  return (
    <div className="proof-group" data-testid="proof-chain">
      <h3 className="proof-group-title">{chainTitle()}</h3>
      {answer.state === "ok" ? (
        <div className="stats">
          <StatTile label="Paid calls" value={answer.paidCalls} note={`Settled payments with no founder wallet in them, to block ${answer.toBlock.toLocaleString("en-US")}.`} testid="outside-paid-calls" />
          <StatTile label="Payers" value={answer.distinctPayers} note="Different outside wallets that paid." testid="outside-payers" />
          <StatTile label="Builders" value={answer.distinctBuilders} note="Different outside wallets that were paid." testid="outside-builders" />
        </div>
      ) : (
        <EmptyState title="Not counted from the chain just now" icon="help" testid="proof-chain-empty" state={answer.state}>
          <p>{answer.reason}</p>
        </EmptyState>
      )}
    </div>
  );
}
