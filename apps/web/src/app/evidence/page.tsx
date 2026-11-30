import Link from "next/link";
import type { Metadata } from "next";
import { ContractsNote, EvidenceTable, EvidenceTiles, SummaryView } from "../../components/evidence-view";
import { Prose } from "../../components/doc-view";
import { PageHead } from "../../components/page-head";
import { ProseEnhancer } from "../../components/prose-enhancer";
import { content } from "../../lib/content";
import { loadConfigFromProcess } from "../../lib/config";
import { ownRowsPhrase } from "../../lib/own-rows";
import { renderMarkdown } from "../../lib/markdown";
import { cached, computeSummary, safeRpcUrl } from "../../lib/summary-handler";
import type { SummaryAnswer } from "../../lib/summary-handler";

export const metadata: Metadata = {
  title: "Evidence",
  description: "The transactions that back a public claim, with explorer links, and the paid-call counts the chain shows.",
};

// One scan serves every visitor for a minute.
const once = cached<SummaryAnswer>(60_000);

export default async function EvidencePage() {
  const config = loadConfigFromProcess();
  const founder = content.founderWallets as { version: number; wallets: unknown[] };
  const answer = await once(() => computeSummary({ config, founderListRaw: content.founderWallets, rpcUrl: safeRpcUrl(process.env["SLUICE_RPC_URL"]), fromBlock: Number(process.env["SLUICE_FROM_BLOCK"]) || null }));
  const intro = renderMarkdown(content.evidence.intro, { source: "docs/EVIDENCE.md", repoUrl: config.repoUrl });
  return (
    <>
      <PageHead eyebrow="Evidence" title="What a transaction on QIE shows">
        <p>
          These are the rows in <span className="mono">docs/EVIDENCE.md</span>. <Link className="link" href="/status">Service status</Link>
        </p>
        <p>
          Verified rows: mainnet {content.evidence.mainnet}{ownRowsPhrase(content.evidence.mainnet, content.evidence.own.mainnet)}; testnet {content.evidence.testnet}{ownRowsPhrase(content.evidence.testnet, content.evidence.own.testnet)}.
        </p>
      </PageHead>
      <div className="wrap stack gap-xl page-body">
        <EvidenceTiles rows={content.evidence.rows} own={content.ownAddresses} />
        <EvidenceTable network="mainnet" rows={content.evidence.rows} own={content.ownAddresses} />
        <EvidenceTable network="testnet" rows={content.evidence.rows} own={content.ownAddresses} />
        <ContractsNote rows={content.evidence.rows} router={config.router} vault={config.vault} network={config.network} shown={content.vault} />
        <SummaryView answer={answer} founder={{ version: founder.version, wallets: founder.wallets.length }} />
        <details className="disclosure">
          <summary className="h-section summary-title">How a row gets here</summary>
          <ProseEnhancer>
            <Prose html={intro.html} source="docs/EVIDENCE.md" />
          </ProseEnhancer>
        </details>
      </div>
    </>
  );
}
