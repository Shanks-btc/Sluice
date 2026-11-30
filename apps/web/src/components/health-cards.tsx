// One card for each thing the live pages depend on, from one status reading. Each says its state three ways: an icon of its own shape, the
// words, and a colour. A service that did not answer is "Unreachable", never fine, and what it would have reported is "Not read".
// No hooks: rendered on the server, by the status page and by the landing page's preview.
import { formatQie } from "../lib/format";
import type { ServiceStatus } from "../lib/service-status";
import { Icon } from "./ui/icons";
import type { IconName } from "./ui/icons";

export type Health = "ok" | "warn" | "down" | "unknown";

export type HealthCardView = { id: string; title: string; state: Health; value: string; note: string };

const ICON: Record<Health, IconName> = { ok: "checkCircle", warn: "alert", down: "cross", unknown: "help" };

/** The cards' words and states, from a reading. */
export function healthViews(status: ServiceStatus): HealthCardView[] {
  const f = status.facilitator;
  const t = status.tools;
  const read = f.configured && f.reachable ? f : undefined;
  const missing = (id: string, title: string): HealthCardView =>
    !f.configured ? { id, title, state: "unknown", value: "Not set", note: "No facilitator is set on this site." } : { id, title, state: "unknown", value: "Not read", note: "The facilitator did not answer." };

  const facilitator: HealthCardView = !f.configured
    ? { id: "facilitator", title: "Facilitator", state: "unknown", value: "Not set", note: "This site has no facilitator to ask." }
    : !f.reachable
      ? { id: "facilitator", title: "Facilitator", state: "down", value: "Unreachable", note: "It did not answer this reading." }
      : f.ok && f.chainMatches && f.routerMatches && f.storeHealthy
        ? { id: "facilitator", title: "Facilitator", state: "ok", value: "Answering", note: "Its chain, router and journal check out." }
        : { id: "facilitator", title: "Facilitator", state: "warn", value: "Answering with problems", note: "The details are listed below the cards on the status page." };

  const tools: HealthCardView = !t.configured
    ? { id: "tools", title: "Tool server", state: "unknown", value: "Not set", note: "This site has no tool server to ask." }
    : !t.reachable
      ? { id: "tools", title: "Tool server", state: "down", value: "Unreachable", note: "It did not answer this reading." }
      : t.chainMatches && t.routerMatches
        ? { id: "tools", title: "Tool server", state: "ok", value: "Answering", note: `${t.tools.length} tool${t.tools.length === 1 ? "" : "s"} priced.` }
        : { id: "tools", title: "Tool server", state: "warn", value: "Answering with problems", note: "Its chain or router differs from this site's." };

  const relayer: HealthCardView = !read
    ? missing("relayer", "Relayer balance")
    : {
        id: "relayer",
        title: "Relayer balance",
        state: read.lowBalance ? "warn" : read.relayerBalanceWei ? "ok" : "unknown",
        value: read.relayerBalanceWei ? `${formatQie(BigInt(read.relayerBalanceWei), 4)} QIE` : "Not reported",
        note: read.lowBalance ? "Below the facilitator's alert level." : "Not below the facilitator's alert level.",
      };

  const kill: HealthCardView = !read
    ? missing("kill", "Kill switch")
    : read.killSwitch
      ? { id: "kill", title: "Kill switch", state: "warn", value: "On", note: "Payments and top-ups are paused." }
      : { id: "kill", title: "Kill switch", state: "ok", value: "Off", note: "Payments and top-ups are accepted." };

  const queue: HealthCardView = !read
    ? missing("queue", "Queue")
    : {
        id: "queue",
        title: "Queue",
        state: read.oldestInFlightAgeSeconds > 600 ? "warn" : "ok",
        value: `${read.queued} waiting`,
        note: `${read.inFlight} in a batch that is not yet recorded.`,
      };

  const rpc: HealthCardView = {
    id: "rpc",
    title: "QIE endpoints",
    state: status.rpc.healthy === 0 ? "down" : status.rpc.healthy < status.rpc.endpoints.length ? "warn" : "ok",
    value: `${status.rpc.healthy} of ${status.rpc.endpoints.length}`,
    note: status.rpc.healthy === 0 ? "None answered with the right chain id." : "Answered with the right chain id.",
  };

  return [facilitator, tools, relayer, kill, queue, rpc];
}

export function HealthCards({ status, only }: { status: ServiceStatus; only?: readonly string[] }) {
  return (
    <ul className="health-grid" data-testid="health-cards">
      {healthViews(status)
        .filter((c) => !only || only.includes(c.id))
        .map((c) => (
          <li key={c.id} className={`health health-${c.state}`} data-health={c.id}>
            <span className="health-head">
              <Icon name={ICON[c.state]} size={22} />
              <span className="health-title">{c.title}</span>
            </span>
            <span className="health-value">{c.value}</span>
            <span className="health-note">{c.note}</span>
          </li>
        ))}
    </ul>
  );
}
