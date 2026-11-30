// The pieces of the product the landing page frames. Each is built from the site's own components and one of three sources: the evidence
// file, a reading of the services this site is set to, or, labelled Sandbox, the spec's test messages and the repository's example code.
// Nothing in a frame is made up for the picture, and a frame with nothing read says so.
import { FACILITATOR_LIMITS } from "../../content/copy";
import { content } from "../../lib/content";
import { claimParts, evidenceStats } from "../../lib/evidence-stats";
import { formatUsdc, shortAddress, shortHash } from "../../lib/format";
import { ownRowsPhrase } from "../../lib/own-rows";
import { readStatusForGlance } from "../../lib/service-status-server";
import { VECTORS, buildSimulation } from "../../lib/simulation";
import { categoryOf } from "../../lib/tool-catalogue";
import { HealthCards } from "../health-cards";
import { CodeBlock } from "../ui/code-block";
import { EmptyState } from "../ui/empty-state";
import { FramedMock, frameLabel } from "../ui/framed-mock";
import { Skeleton } from "../ui/skeleton";
import { ToolCard } from "../ui/tool-card";

const step = (id: "payment_required" | "sign") => buildSimulation().find((s) => s.id === id)!.body;

/** The agent wallet's part of a call: the payment it signs, from the spec's test vector, and the limits it signs inside. */
export function SignedIntentPreview() {
  const { message, signature } = step("sign") as { message: Record<string, string>; signature: string };
  const tool = VECTORS.toolIds.find((t) => t.toolId === message.toolId)?.toolName;
  return (
    <FramedMock title="Agent wallet: one signed payment" label="Sandbox" note="A test vector from the spec, signed by a throwaway key. No wallet, no chain and no funds.">
      <div className="preview-split">
        <dl className="kv">
          <div><dt>Tool</dt><dd>{tool ?? shortHash(message.toolId ?? "")}</dd></div>
          <div><dt>Price</dt><dd>{formatUsdc(BigInt(message.amount ?? "0"))} QUSDC</dd></div>
          <div><dt>From</dt><dd>{shortAddress(message.payer ?? "")}</dd></div>
          <div><dt>Paid to</dt><dd>{shortAddress(message.payee ?? "")}</dd></div>
          <div><dt>Nonce</dt><dd>{shortHash(message.nonce ?? "")}</dd></div>
          <div><dt>Signature</dt><dd>{shortHash(signature.slice(0, 66))}…</dd></div>
        </dl>
        <ul className="limit-list" aria-label="The limits an agent key signs inside">
          <li><span className="limit-name">Budget</span> The most the key may spend in all.</li>
          <li><span className="limit-name">Cap per call</span> The most one payment may be.</li>
          <li><span className="limit-name">Expiry</span> When the key stops working.</li>
          <li><span className="limit-name">Tools</span> Which tools, and which payee, it may pay.</li>
        </ul>
      </div>
    </FramedMock>
  );
}

/** What a paid tool answers to a call that carries no payment: the spec's own offer. */
export function PaymentRequiredPreview() {
  const result = step("payment_required") as { isError?: boolean; structuredContent?: unknown };
  return (
    <FramedMock title="Tool result: payment required" label="Sandbox" note="Built by the SDK from the spec's test vector.">
      {/* A box that scrolls has to be reachable from the keyboard. */}
      {/* eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex */}
      <pre className="code code-scroll" tabIndex={0} aria-label="A payment-required tool result">{JSON.stringify({ isError: result.isError, structuredContent: result.structuredContent }, null, 2)}</pre>
    </FramedMock>
  );
}

export function SnippetPreview() {
  return (
    <FramedMock title="A paid tool in your MCP server" label="Sandbox" note="The repository's own example. A test type-checks it against the SDK.">
      <div className="code-scroll-wrap">
        <CodeBlock code={content.snippets.wrapTool} title="wrap-tool.ts" />
      </div>
    </FramedMock>
  );
}

/** The newest rows of the evidence file. They link to the explorer on the evidence page and in the proof section. */
export function EvidencePreview({ title = "Evidence file: mainnet", limit = 5 }: { title?: string; limit?: number }) {
  const stats = evidenceStats(content.evidence.rows, content.ownAddresses);
  const newest = content.evidence.rows.filter((r) => r.network === "mainnet").sort((a, b) => b.date.localeCompare(a.date)).slice(0, limit);
  return (
    <FramedMock title={title} label={stats.mainnet > 0 ? "Live" : "Not read"} note={`${stats.mainnet} verified rows${ownRowsPhrase(stats.mainnet, stats.ownMainnet)}.`}>
      {newest.length === 0 ? (
        <EmptyState title="No mainnet rows yet" icon="document">
          <p>A row is added after a real transaction has been read back from the chain.</p>
        </EmptyState>
      ) : (
        <ul className="mini-rows">
          {newest.map((r) => (
            <li key={`${r.hash}-${r.event}-${r.claim ?? ""}`}>
              <span className="mini-main">
                <span className="mini-title">{claimParts(r).type}</span>
                <span className="muted">
                  {r.date.slice(0, 10)} · block <span className="num">{r.block}</span>
                  {claimParts(r).detail.startsWith("tool ") ? ` · ${claimParts(r).detail}` : ""}
                </span>
              </span>
              <span className="mini-side mono">
                <span>{r.amount === "—" ? r.event : `${r.amount} QUSDC`}</span>
                <span className="muted">{shortHash(r.hash)}</span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </FramedMock>
  );
}

export function PreviewPending({ title }: { title: string }) {
  return (
    <FramedMock title={title} label="Not read">
      <Skeleton text="Reading the services…" lines={3} />
    </FramedMock>
  );
}

function NothingRead({ title, reason }: { title: string; reason: string }) {
  return (
    <FramedMock title={title} label="Not read">
      <EmptyState title="Nothing was read" icon="help">
        <p>{reason}</p>
      </EmptyState>
    </FramedMock>
  );
}

const NO_SERVICES = "This site is not set to a facilitator or a tool server, so there is nothing to read.";

/** The builder's side: the tools and prices the tool server declares right now. */
export async function ToolsPreview() {
  const title = "Builder dashboard: priced tools";
  const status = await readStatusForGlance();
  if (!status) return <NothingRead title={title} reason={NO_SERVICES} />;
  const t = status.tools;
  if (!t.configured || !t.reachable || t.tools.length === 0) return <NothingRead title={title} reason="The tool server gave no prices in this reading." />;
  return (
    <FramedMock title={title} label={frameLabel(status.realFunds)} note={`Names and prices as the tool server states them, on ${status.network}.`}>
      <div className="tool-grid">
        {t.tools.map((tool) => (
          <ToolCard key={tool.name} name={tool.name} price={tool.price} category={categoryOf(tool.name)} status={{ label: "Priced", tone: "info" }} />
        ))}
      </div>
    </FramedMock>
  );
}

export async function HealthPreview() {
  const title = "Status: the services";
  const status = await readStatusForGlance();
  if (!status) return <NothingRead title={title} reason={NO_SERVICES} />;
  return (
    <FramedMock title={title} label={frameLabel(status.realFunds)} note={`A reading of ${status.network}, at most fifteen minutes old. The status page reads again when you open it.`}>
      <HealthCards status={status} />
    </FramedMock>
  );
}

/** The facilitator's limits that are constants in code, and what it reports of its kill switch and relayer. */
export async function ControlsPreview() {
  const title = "Limits and switches";
  const status = await readStatusForGlance();
  // The relayer's daily spend, one top-up, and what one payer may have queued in a day.
  const shown = [FACILITATOR_LIMITS[0], FACILITATOR_LIMITS[2], FACILITATOR_LIMITS[7]] as const;
  return (
    <FramedMock title={title} label={status ? frameLabel(status.realFunds) : "Sandbox"} note="Defaults in code, which an operator may lower. No setting can pass a ceiling.">
      <div className="stack">
        {status ? <HealthCards status={status} only={["kill", "relayer"]} /> : null}
        <dl className="kv kv-wide">
          {shown.map(([what, def, ceiling]) => (
            <div key={what}>
              <dt>{what}</dt>
              <dd>
                {def} <span className="muted">(ceiling {ceiling})</span>
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </FramedMock>
  );
}
