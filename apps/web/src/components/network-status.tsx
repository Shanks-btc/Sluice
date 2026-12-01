// The header's status light, linked to the status section of the evidence page. It is read on the server (src/lib/service-status-server.ts); the words say what the
// colour and shape show, and a reading that is missing or failed is neutral.
import Link from "next/link";
import { isProductionBuild, loadConfigFromProcess } from "../lib/config";
import { dotFor, dotLabel } from "../lib/network-status";
import type { Dot } from "../lib/network-status";
import { readStatusForGlance } from "../lib/service-status-server";

export function StatusDot({ dot }: { dot: Dot }) {
  return (
    <Link href="/evidence#status" className="net-dot" data-dot={dot.state} title={`${dot.label}: ${dot.text}`}>
      <span className={`dot dot-${dot.state}`} aria-hidden="true" />
      <span className="net-dot-label">{dot.label}</span>
      <span className="sr-only">: {dot.text} Open the status section.</span>
    </Link>
  );
}

const network = () => ({ ...loadConfigFromProcess().network, production: isProductionBuild() });

/** Shown while the reading is on its way. */
export function StatusDotPending() {
  return <StatusDot dot={{ state: "neutral", label: dotLabel(network()), text: "reading the services" }} />;
}

export async function NetworkStatus() {
  const status = await readStatusForGlance();
  return <StatusDot dot={dotFor(network(), status)} />;
}
