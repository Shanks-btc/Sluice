// The live status and where each part stands, shown at /status and as the status section of the evidence page, from the same reading.
import { content } from "../lib/content";
import type { ServiceStatus } from "../lib/service-status";
import { StatusGrid } from "./status-badge";
import type { ContractAddresses } from "./status-badge";
import { StatusView } from "./status-view";

/** The router from the mainnet Deployed row, and the vault the explorer's saved answer names. */
export function mainnetAddresses(): ContractAddresses {
  const deployed = content.evidence.rows.find((r) => r.network === "mainnet" && r.event === "Deployed");
  return { router: deployed?.contract ?? null, vault: content.vault?.vault ?? null };
}

/** What has been tried with real MCP clients, from the README's own status row. */
export function clientTestingLine(status: string): string {
  return status === "Not yet live" ? "MCP client setup: documented, not yet tested with real clients." : `MCP client setup: ${status}.`;
}

export function StatusSection({ status, heading = "h2" }: { status: ServiceStatus; heading?: "h2" | "h3" }) {
  const Title = heading;
  return (
    <div className="stack gap-xl">
      <StatusView status={status} heading={heading} />
      <section className="stack" aria-labelledby="parts-title">
        <Title id="parts-title" className="h-section">Where each part stands</Title>
        <StatusGrid rows={content.evidence.rows} addresses={mainnetAddresses()} itemHeading={heading === "h2" ? "h3" : "h4"} />
        <p className="muted">A part shows as deployed only with a verified mainnet row in the evidence file.</p>
        <p className="muted" data-testid="client-testing">{clientTestingLine(content.readme.clientStatus)}</p>
      </section>
    </div>
  );
}
