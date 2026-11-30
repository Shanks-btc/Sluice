// The pieces of the product the landing page frames, built from the site's own components and a reading of the services this site is set to.
// Nothing in a frame is made up for the picture, and a frame with nothing read says so.
import { readStatusForGlance } from "../../lib/service-status-server";
import { categoryOf } from "../../lib/tool-catalogue";
import { HealthCards } from "../health-cards";
import { EmptyState } from "../ui/empty-state";
import { FramedMock, frameLabel } from "../ui/framed-mock";
import { Skeleton } from "../ui/skeleton";
import { ToolCard } from "../ui/tool-card";

export function PreviewPending({ title }: { title: string }) {
  return (
    <FramedMock title={title} label="Not read">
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
      <FramedMock title={title} label="Not read">
        <EmptyState title="No prices read" icon="help">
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
    <FramedMock title="Limits and switches" label={status ? frameLabel(status.realFunds) : "Not read"} note={status ? "Switch and balance as the facilitator reports them." : NO_SERVICES}>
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
