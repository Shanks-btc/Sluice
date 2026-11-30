// The paid-call counts the evidence page and the landing page share. Server code only. One scan of the chain serves every visitor for a
// minute, on either page. The landing page only glances: it reuses a complete count for ten minutes, and waits four seconds at most for one.
import { loadConfigFromProcess, summaryEnvFromProcess } from "./config";
import { content } from "./content";
import { cached, computeSummary, glanced, safeRpcUrl } from "./summary-handler";
import type { SummaryAnswer } from "./summary-handler";

const once = cached<SummaryAnswer>(60_000);

export const readSummaryCached = (): Promise<SummaryAnswer> =>
  once(() => {
    const { rpcUrl, fromBlock } = summaryEnvFromProcess();
    return computeSummary({ config: loadConfigFromProcess(), founderListRaw: content.founderWallets, rpcUrl: safeRpcUrl(rpcUrl), fromBlock });
  });

export const readSummaryForGlance = glanced(readSummaryCached, { ttlMs: 10 * 60_000, waitMs: 4_000 });
