// The /status page's body. It only shows what src/lib/service-status.ts read: nothing here is a number the page made up, and a service that
// could not be read is shown as unreachable, never as fine. No hooks and no client code: it is rendered on the server.
import { formatQie, formatUtc } from "../lib/format";
import { LOW_BALANCE_LABEL, onlyRelayerLow } from "../lib/service-status";
import type { ServiceStatus } from "../lib/service-status";
import { HealthCards } from "./health-cards";
import { Icon } from "./ui/icons";
import type { IconName } from "./ui/icons";

const OVERALL: Record<ServiceStatus["overall"], { label: string; tag: string; icon: IconName; tone: string }> = {
  operational: { label: "Working", tag: "tag tag-success", icon: "checkCircle", tone: "ok" },
  degraded: { label: "Working with problems", tag: "tag tag-warn", icon: "alert", tone: "warn" },
  down: { label: "Not working", tag: "tag tag-error", icon: "cross", tone: "down" },
  not_configured: { label: "Nothing to check", tag: "tag", icon: "help", tone: "unknown" },
};

/** "42 seconds ago", "5 minutes ago", "3 hours ago". */
export function ago(seconds: number): string {
  if (seconds < 90) return `${seconds} second${seconds === 1 ? "" : "s"} ago`;
  if (seconds < 5400) return `${Math.round(seconds / 60)} minutes ago`;
  if (seconds < 172_800) return `${Math.round(seconds / 3600)} hours ago`;
  return `${Math.round(seconds / 86_400)} days ago`;
}

/** The facilitator's open alerts by name, a repeated one with how many times. */
export function alertNames(alerts: readonly string[]): string {
  const counts = new Map<string, number>();
  for (const a of alerts) counts.set(a, (counts.get(a) ?? 0) + 1);
  return [...counts].map(([name, n]) => (n === 1 ? name : `${name} (${n})`)).join(", ");
}

const yesNo = (ok: boolean, good = "Yes", bad = "No") => <span className={ok ? "tag tag-success" : "tag tag-warn"}>{ok ? good : bad}</span>;

export function StatusView({ status, heading: Title = "h2" }: { status: ServiceStatus; heading?: "h2" | "h3" }) {
  const o = OVERALL[status.overall];
  // A low balance alone is said as what it is. The problem itself stays listed under it.
  const label = onlyRelayerLow(status) ? LOW_BALANCE_LABEL : o.label;
  const f = status.facilitator;
  const t = status.tools;
  return (
    <div className="stack gap-xl" data-testid="status-view">
      <div className={`overall health-${o.tone}`} data-testid="status-overall">
        <span className="overall-icon">
          <Icon name={o.icon} size={30} />
        </span>
        <div className="stack gap-sm">
          <p className="overall-line">
            <span className={o.tag} data-testid="status-overall-tag">{label}</span>
          </p>
          <p className="muted">
            {status.network}, chain {status.chainId}{status.realFunds ? ", real funds" : ", no real funds"}. Read {formatUtc(Math.floor(status.checkedAt / 1000))}; an answer is held for up to ten seconds.
          </p>
          {status.problems.length > 0 ? (
            <ul className="problems" data-testid="status-problems">
              {status.problems.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
          ) : (
            <p>Everything this page can read from the facilitator, the tool server and the QIE nodes looks as it should.</p>
          )}
        </div>
      </div>

      <section className="stack health-section" aria-labelledby="cards-status">
        <Title id="cards-status" className="sr-only">At a glance</Title>
        <HealthCards status={status} />
      </section>

      <div className="status-columns">
        <section className="stack" aria-labelledby="fac-status">
          <Title id="fac-status" className="h-section">Facilitator</Title>
          {!f.configured ? (
            <p className="empty" data-testid="facilitator-status">No facilitator is set on this site.</p>
          ) : !f.reachable ? (
            <p className="banner banner-error" role="alert" data-testid="facilitator-status">The facilitator is not answering. {f.reason}</p>
          ) : (
            <div className="table-wrap" data-testid="facilitator-status">
              <table className="table">
                <tbody>
                  <tr><th scope="row">Healthy</th><td>{yesNo(f.ok)}</td></tr>
                  <tr><th scope="row">Kill switch</th><td>{f.killSwitch ? <span className="tag tag-warn">On: payments and top-ups paused</span> : <span className="tag tag-success">Off</span>}</td></tr>
                  <tr><th scope="row">Relayer QIE</th><td><span className="mono">{f.relayerBalanceWei ? `${formatQie(BigInt(f.relayerBalanceWei), 4)} QIE` : "not reported"}</span> {f.lowBalance ? <span className="tag tag-warn">Low</span> : <span className="tag tag-success">Enough</span>}</td></tr>
                  <tr><th scope="row">Waiting for a batch</th><td data-testid="status-queued">{f.queued}</td></tr>
                  <tr><th scope="row">In a batch, not yet recorded</th><td>{f.inFlight}{f.inFlight > 0 ? `, the oldest ${ago(f.oldestInFlightAgeSeconds)}` : ""}</td></tr>
                  <tr><th scope="row">Last settled</th><td data-testid="status-last-settled">{f.lastSettled ? `${ago(f.lastSettled.ageSeconds)}${f.lastSettled.blockNumber !== null ? `, block ${f.lastSettled.blockNumber.toLocaleString("en-US")}` : ""}` : "Nothing settled yet"}</td></tr>
                  <tr><th scope="row">Journal</th><td>{yesNo(f.storeHealthy, "Healthy", "Not healthy")}</td></tr>
                  <tr><th scope="row">Chain</th><td>{f.chainId ?? "not reported"} {yesNo(f.chainMatches, "Matches this site", "Different from this site")}</td></tr>
                  <tr><th scope="row">Router</th><td>{yesNo(f.routerMatches, "Matches this site", "Different from this site")}</td></tr>
                  <tr><th scope="row">Open alerts</th><td>{f.alerts.length === 0 ? "None" : alertNames(f.alerts)}</td></tr>
                  {f.resolvedAlerts && f.resolvedAlerts.length > 0 && f.relayerBalanceWei && f.lowBalanceThresholdWei ? (
                    <tr><th scope="row">Alerts that have ended</th><td data-testid="status-ended-alerts">{alertNames(f.resolvedAlerts)}: the relayer holds {formatQie(BigInt(f.relayerBalanceWei), 4)} QIE, at or above its alert level of {formatQie(BigInt(f.lowBalanceThresholdWei), 4)} QIE, so they are not counted as open.</td></tr>
                  ) : null}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <div className="stack gap-xl">
          <section className="stack" aria-labelledby="tools-status">
            <Title id="tools-status" className="h-section">Tool server</Title>
            {!t.configured ? (
              <p className="empty" data-testid="tools-status">No tool server is set on this site.</p>
            ) : !t.reachable ? (
              <p className="banner banner-error" role="alert" data-testid="tools-status">The tool server is not answering. {t.reason}</p>
            ) : (
              <div className="table-wrap" data-testid="tools-status">
                <table className="table">
                  <tbody>
                    <tr><th scope="row">Chain</th><td>{yesNo(t.chainMatches, "Matches this site", "Different from this site")}</td></tr>
                    <tr><th scope="row">Router</th><td>{yesNo(t.routerMatches, "Matches this site", "Different from this site")}</td></tr>
                    <tr><th scope="row">Tools</th><td>{t.tools.length === 0 ? "None" : t.tools.map((x) => `${x.name} (${x.price} QUSDC)`).join(", ")}</td></tr>
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className="stack" aria-labelledby="rpc-status">
            <Title id="rpc-status" className="h-section">QIE endpoints</Title>
            <p className="muted">Pages read through the earliest endpoint with the right chain id, then fall back.</p>
            <div className="table-wrap">
              <table className="table" data-testid="rpc-status">
                <thead>
                  <tr><th>Endpoint</th><th>State</th><th className="right">Time</th></tr>
                </thead>
                <tbody>
                  {status.rpc.endpoints.map((e) => (
                    <tr key={e.host}>
                      <td data-label="Endpoint" className="mono">{e.host}</td>
                      <td data-label="State">{e.ok ? <span className="tag tag-success">Answers</span> : <span className="tag tag-warn">{e.reason === "timeout" ? "Too slow" : e.reason === "wrong_chain" ? "Wrong chain" : "Not answering"}</span>}</td>
                      <td data-label="Time" className="right num">{e.ok ? `${e.ms} ms` : ""}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="muted">{status.rpc.healthy} of {status.rpc.endpoints.length} answering.</p>
          </section>
        </div>
      </div>
    </div>
  );
}
