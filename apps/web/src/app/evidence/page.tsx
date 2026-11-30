import type { Metadata } from "next";
import { ContractsNote, EvidenceTable, EvidenceTiles, SummaryView } from "../../components/evidence-view";
import { Prose } from "../../components/doc-view";
import { PageHead } from "../../components/page-head";
import { ProseEnhancer } from "../../components/prose-enhancer";
import { content } from "../../lib/content";
import { loadConfigFromProcess } from "../../lib/config";
import { ownRowsPhrase } from "../../lib/own-rows";
import { renderMarkdown } from "../../lib/markdown";
import { readSummaryCached } from "../../lib/summary-server";

export const metadata: Metadata = {
  title: "Evidence",
  description: "The transactions that back a public claim, with explorer links, and the paid-call counts the chain shows.",
};

export default async function EvidencePage() {
  const config = loadConfigFromProcess();
  const founder = content.founderWallets as { version: number; wallets: unknown[] };
  // One scan serves every visitor for a minute, here and on the landing page.
  const answer = await readSummaryCached();
  const intro = renderMarkdown(content.evidence.intro, { source: "docs/EVIDENCE.md", repoUrl: config.repoUrl });
  return (
    <>
      <PageHead eyebrow="Evidence" title="What a transaction on QIE shows">
        <p>
          Sluice claims what a transaction can show. These are the rows in <span className="mono">docs/EVIDENCE.md</span>. Verified rows: mainnet {content.evidence.mainnet}{ownRowsPhrase(content.evidence.mainnet, content.evidence.own.mainnet)}; testnet {content.evidence.testnet}{ownRowsPhrase(content.evidence.testnet, content.evidence.own.testnet)}.
        </p>
      </PageHead>
      <div className="wrap stack gap-xl page-body">
        <EvidenceTiles rows={content.evidence.rows} own={content.ownAddresses} />
        <EvidenceTable network="mainnet" rows={content.evidence.rows} own={content.ownAddresses} />
        <EvidenceTable network="testnet" rows={content.evidence.rows} own={content.ownAddresses} />
        <ContractsNote rows={content.evidence.rows} router={config.router} vault={config.vault} network={config.network} shown={content.vault} />
        <SummaryView answer={answer} founder={{ version: founder.version, wallets: founder.wallets.length }} />
        <details className="disclosure" open>
          <summary className="h-section summary-title">How a row gets here</summary>
          <ProseEnhancer>
            <Prose html={intro.html} source="docs/EVIDENCE.md" />
          </ProseEnhancer>
        </details>
      </div>
    </>
  );
}
