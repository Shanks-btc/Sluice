import Link from "next/link";
import type { Metadata } from "next";
import { Suspense } from "react";
import { ContractsNote, EvidenceTable, EvidenceTiles, SummaryPending, SummaryView } from "../../components/evidence-view";
import { PageHead } from "../../components/page-head";
import { StatusSection } from "../../components/status-section";
import { Skeleton } from "../../components/ui/skeleton";
import { content } from "../../lib/content";
import { loadConfigFromProcess } from "../../lib/config";
import type { AppConfig } from "../../lib/config";
import { readStatusCached } from "../../lib/service-status-server";
import { cached, computeSummary, safeRpcUrl } from "../../lib/summary-handler";
import type { SummaryAnswer } from "../../lib/summary-handler";
import { dataCacheStore } from "../../lib/summary-store";

export const metadata: Metadata = {
  title: "Evidence",
  description: "The transactions that back a public claim, with explorer links, the paid-call counts the chain shows, and the live status of the services.",
};

// One scan serves every visitor for a minute. An answer that is still reading is not kept, so the next visit carries on.
const once = cached<SummaryAnswer>(60_000, Date.now, (answer) => answer.state !== "catching_up");

/** The status as the services give it now: the same reading, held for ten seconds, that /status shows. */
async function LiveStatus() {
  return <StatusSection status={await readStatusCached()} heading="h3" />;
}

/** The paid-call counts, read from the chain. The rest of the page does not wait for them. */
async function PaidCallCounts({ config }: { config: AppConfig }) {
  const founder = content.founderWallets as { version: number; wallets: unknown[] };
  const rpcUrl = safeRpcUrl(process.env["SLUICE_RPC_URL"]);
  const answer = await once(() => computeSummary({ config, founderListRaw: content.founderWallets, rpcUrl, fromBlock: Number(process.env["SLUICE_FROM_BLOCK"]) || null, store: dataCacheStore(rpcUrl ?? config.rpcUrl) }));
  return <SummaryView answer={answer} founder={{ version: founder.version, wallets: founder.wallets.length }} />;
}

export default function EvidencePage() {
  const config = loadConfigFromProcess();
  // A table is shown for a network only when it has something to show; mainnet's is always there.
  const otherRows = content.evidence.rows.some((r) => r.network === "testnet");
  return (
    <>
      <PageHead eyebrow="Evidence" title="What a transaction on QIE shows">
        <p>
          The recorded rows of <span className="mono">docs/EVIDENCE.md</span>. <a className="link" href="#status">Live status</a>
        </p>
      </PageHead>
      <div className="wrap stack gap-xl page-body">
        <EvidenceTiles rows={content.evidence.rows} own={content.ownAddresses} />
        <EvidenceTable network="mainnet" rows={content.evidence.rows} own={content.ownAddresses} />
        {otherRows ? <EvidenceTable network="testnet" rows={content.evidence.rows} own={content.ownAddresses} /> : null}
        <ContractsNote rows={content.evidence.rows} router={config.router} vault={config.vault} network={config.network} shown={content.vault} />
        <Suspense fallback={<SummaryPending />}>
          <PaidCallCounts config={config} />
        </Suspense>
        <section id="status" className="stack gap-lg" aria-labelledby="status-heading">
          <h2 id="status-heading" className="h-section">Status</h2>
          <Suspense fallback={<Skeleton text="Reading the services…" lines={4} />}>
            <LiveStatus />
          </Suspense>
        </section>
        <section className="stack" aria-labelledby="method-title">
          <h2 id="method-title" className="h-section">How a row gets here</h2>
          <p>The recorder reads each transaction back from QIE before adding it.</p>
          <p>A row shows that a transaction happened, not who else used Sluice.</p>
          <p>
            <Link className="link" href="/docs/evidence-method">How evidence is recorded, and what each claim shows</Link>
          </p>
        </section>
      </div>
    </>
  );
}
