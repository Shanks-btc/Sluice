// What the header's small status light shows, from a status reading. Green only for a reading that found everything working; a service that
// did not answer, a reading that could not be made and a site with nothing to ask are all neutral, never green.
import { formatUtc } from "./format";
import type { ServiceStatus } from "./service-status";

export type DotState = "ok" | "warn" | "neutral";

export type Dot = { state: DotState; label: string; text: string };

/** The short name beside the light: "Mainnet" only for QIE mainnet with real funds. */
export const dotLabel = (network: { chainId: number; realFunds: boolean }): string => (network.chainId === 1990 && network.realFunds ? "Mainnet" : network.chainId === 1983 ? "Testnet" : "Local");

export function dotFor(network: { chainId: number; realFunds: boolean }, status: ServiceStatus | null): Dot {
  const label = dotLabel(network);
  if (!status) return { state: "neutral", label, text: "no reading of the services" };
  const read = ` Read ${formatUtc(Math.floor(status.checkedAt / 1000))}.`;
  if (status.overall === "operational") return { state: "ok", label, text: `services working.${read}` };
  if (status.overall === "degraded") return { state: "warn", label, text: `services working with problems.${read}` };
  if (status.overall === "down") return { state: "neutral", label, text: `a service is not answering.${read}` };
  return { state: "neutral", label, text: "nothing to check on this site" };
}
