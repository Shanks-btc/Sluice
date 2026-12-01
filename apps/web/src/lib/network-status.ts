// What the header's small status light shows, from a status reading. Green only for a reading that found everything working; a service that
// did not answer, a reading that could not be made and a site with nothing to ask are all neutral, never green.
import { formatUtc } from "./format";
import { onlyRelayerLow } from "./service-status";
import type { ServiceStatus } from "./service-status";

export type DotState = "ok" | "warn" | "neutral";

export type Dot = { state: DotState; label: string; text: string };

/** What the label is worked out from: the network the site is set to, and whether this is a production build. */
export type DotNetwork = { chainId: number; realFunds: boolean; production: boolean };

/**
 * The short name beside the light. "Mainnet" only for QIE mainnet with real funds, which is what a deployed build shows. "Local" only in
 * local development. A production build pointed at a local node is neither: it says "Test chain" rather than claim mainnet.
 */
export function dotLabel(network: DotNetwork): string {
  if (network.realFunds && network.chainId === 1990) return "Mainnet";
  if (network.chainId === 1983) return "Testnet";
  return network.production ? "Test chain" : "Local";
}

export function dotFor(network: DotNetwork, status: ServiceStatus | null): Dot {
  const label = dotLabel(network);
  if (!status) return { state: "neutral", label, text: "no reading of the services" };
  const read = ` Read ${formatUtc(Math.floor(status.checkedAt / 1000))}.`;
  if (status.overall === "operational") return { state: "ok", label, text: `services working.${read}` };
  if (onlyRelayerLow(status)) return { state: "warn", label, text: `relayer balance low, top-up pending.${read}` };
  if (status.overall === "degraded") return { state: "warn", label, text: `services working with problems.${read}` };
  if (status.overall === "down") return { state: "neutral", label, text: `a service is not answering.${read}` };
  return { state: "neutral", label, text: "nothing to check on this site" };
}
