// The status reader the /status page and the /api/status route share, built once per server instance so that its held answer is shared.
// Server code only: it reads the services from the server and keeps the answer for a few seconds.
//
// The header's status light and the landing page only glance at it. They reuse a reading up to fifteen minutes old, because every reading of
// a hosted facilitator costs its database commands from a free allowance (docs/HOSTING-VERCEL.md), and a light on every page must not spend
// that allowance. With no facilitator and no tool server set there is nothing to ask, and nothing is asked.
import { loadConfigFromProcess } from "./config";
import { cachedStatusReader, readServiceStatus } from "./service-status";
import type { ServiceStatus } from "./service-status";

let latest: ServiceStatus | undefined;

export const readStatusCached = cachedStatusReader(async () => {
  const status = await readServiceStatus(loadConfigFromProcess());
  latest = status;
  return status;
}, 10_000);

export const GLANCE_TTL_MS = 15 * 60_000;

/** A reading for a glance: the latest one while it is under fifteen minutes old, otherwise a new one. Null when there is none to show. */
export async function readStatusForGlance(): Promise<ServiceStatus | null> {
  const config = loadConfigFromProcess();
  if (!config.facilitatorUrl && !config.toolsUrl) return null;
  if (latest && Date.now() - latest.checkedAt < GLANCE_TTL_MS) return latest;
  try {
    return await readStatusCached();
  } catch {
    return null;
  }
}
