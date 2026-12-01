// Where the Evidence page saves the pieces of its scan: Next's data cache, which outlasts a restart of the server (on disk when the
// site runs itself, in the platform's cache on Vercel) and needs no setting. If the platform drops a piece it is read from the chain
// again. A chain on this machine can be wiped and started again with the same addresses, so what is read from one is saved only for as
// long as this process runs. Server code only.
import { randomUUID } from "node:crypto";
import { unstable_cache } from "next/cache";
import { isLocalUrl } from "./networks";
import type { CheckpointStore } from "./scan-checkpoint";

const thisRun = randomUUID();

export function dataCacheStore(rpcUrl: string): CheckpointStore {
  const scope = isLocalUrl(rpcUrl) ? thisRun : "chain";
  return (key, read) => unstable_cache(read, ["sluice-settled", scope, ...key], { revalidate: false })();
}
