// The pieces of the product the landing page frames, built from the site's own components, the repository's example code and a reading of
// the services this site is set to. Nothing in a frame is made up for the picture, and a frame with nothing read says so.
import { content } from "../../lib/content";
import { readStatusForGlance } from "../../lib/service-status-server";
import { categoryOf } from "../../lib/tool-catalogue";
import { HealthCards } from "../health-cards";
import { CodeBlock } from "../ui/code-block";
import { EmptyState } from "../ui/empty-state";
import { FramedMock, frameLabel } from "../ui/framed-mock";
import { Skeleton } from "../ui/skeleton";
import { ToolCard } from "../ui/tool-card";

export function PreviewPending({ title }: { title: string }) {
  return (
    <FramedMock title={title} label="Reading">
      <Skeleton text="Reading the services…" lines={3} />
    </FramedMock>
  );
}

const NO_SERVICES = "This site is not set to a facilitator or a tool server.";

/** The builder's side: the tools and prices the tool server declares right now. */
export async function ToolsPreview() {
  const title = "Priced tools";
  const status = await readStatusForGlance();
  const tools = status?.tools;
  if (!status || !tools || !tools.configured || !tools.reachable || tools.tools.length === 0) {
    return (
      <FramedMock title={title} label="No data">
        <EmptyState title="No prices to show" icon="help">
          <p>{status ? "The tool server gave no prices in this reading." : NO_SERVICES}</p>
        </EmptyState>
      </FramedMock>
    );
  }
  return (
    <FramedMock title={title} label={frameLabel(status.realFunds)} note={`From the tool server, on ${status.network}.`}>
      <div className="tool-grid">
        {tools.tools.map((tool) => (
          <ToolCard key={tool.name} name={tool.name} price={tool.price} category={categoryOf(tool.name)} />
        ))}
      </div>
    </FramedMock>
  );
}

/** The SDK call that puts a price on a tool: the repository's own example. */
export function SnippetPreview() {
  return (
    <FramedMock title="A paid tool in your MCP server" label="Example" note="The repository's own example. A test type-checks it against the SDK.">
      <div className="code-scroll-wrap">
        <CodeBlock code={content.snippets.wrapTool} title="wrap-tool.ts" />
      </div>
    </FramedMock>
  );
}

const LIMITS = [
  ["Budget", "All a key may spend."],
  ["Cap per call", "The most one payment may be."],
  ["Expiry", "When the key stops."],
  ["Tools", "What it may pay for."],
] as const;

/** The limits an agent key works inside, and what the facilitator reports of its kill switch and relayer. */
export async function ControlsPreview() {
  const status = await readStatusForGlance();
  return (
    <FramedMock title="Limits and switches" label={status ? frameLabel(status.realFunds) : "No data"} note={status ? "Switch and balance as the facilitator reports them." : NO_SERVICES}>
      <div className="stack">
        <ul className="limit-grid" aria-label="What limits an agent key">
          {LIMITS.map(([name, what]) => (
            <li key={name}>
              <span className="limit-name">{name}</span>
              <span className="muted">{what}</span>
            </li>
          ))}
        </ul>
        {status ? <HealthCards status={status} only={["kill", "relayer"]} /> : null}
      </div>
    </FramedMock>
  );
}

/** The services, as the latest reading has them. */
export async function HealthPreview() {
  const title = "Services";
  const status = await readStatusForGlance();
  if (!status) {
    return (
      <FramedMock title={title} label="No data">
        <EmptyState title="No reading to show" icon="help">
          <p>{NO_SERVICES}</p>
        </EmptyState>
      </FramedMock>
    );
  }
  return (
    <FramedMock title={title} label={frameLabel(status.realFunds)} note={`A reading of ${status.network}, at most fifteen minutes old.`}>
      <HealthCards status={status} />
    </FramedMock>
  );
}
