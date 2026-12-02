// The status badges on the site, from one typed list. Each entry says what state a component is in, and that state is held to two
// other records by tests: the README's status table (the same words for the same surfaces) and docs/EVIDENCE.md (a component is
// Live only when the mainnet events that show it working each have a verified row). `effectiveStatus` applies the second rule at
// run time too, so a badge cannot say Live without evidence even if this list were edited to say so. The site's badges say less:
// only what a mainnet row shows about the part itself (`siteStatus`).
import type { EvidenceRow } from "../../../src/evidence";

export const STATUSES = ["Live", "Tested on a fork", "Not yet live"] as const;
export type Status = (typeof STATUSES)[number];

export type ComponentId = "contracts" | "facilitator" | "proxy" | "wallet-mcp";

export type ComponentStatus = {
  id: ComponentId;
  name: string;
  /** One plain sentence about what it is. */
  summary: string;
  status: Status;
  /** The README status-table rows this entry stands for. Their status words must equal this one. */
  readmeSurfaces: readonly string[];
  /** The events in docs/EVIDENCE.md that must each have a verified mainnet row before this can be Live. */
  evidenceEvents: readonly string[];
  /** The test that backs "Tested on a fork". */
  testFile: string;
  /** The event whose verified mainnet row shows this part on QIE. A part with none, or no such row, shows that there is no mainnet record. */
  deployedBy?: string;
};

/** The one row of the README's status table that stands for the facilitator, the proxy and the wallet MCP: they are tested on a fork together. */
const SERVICES_ROW = "Services and agent tools: the paidTool middleware, the facilitator's verify, settle and status, relayed withdrawal and agent authorisation, the payment proxy, the wallet MCP, and the paid-call summary with founder wallets left out";

export const COMPONENTS: readonly ComponentStatus[] = [
  {
    id: "contracts",
    name: "Contracts",
    summary: "The router and the vault: balances, signed settlement, session keys.",
    status: "Live",
    readmeSurfaces: ["PaymentRouter: deposit, settle, batch settle, withdraw, refund"],
    evidenceEvents: ["Deposited", "Settled", "Withdrawn", "Refunded"],
    testFile: "test/fork/qusdc.fork.test.ts",
    deployedBy: "Deployed",
  },
  {
    id: "facilitator",
    name: "Facilitator",
    summary: "Verifies payments, queues them and settles in batches, within hard caps.",
    status: "Tested on a fork",
    readmeSurfaces: [SERVICES_ROW],
    evidenceEvents: ["Settled"],
    testFile: "test/fork/mcp.fork.test.ts",
  },
  {
    id: "proxy",
    name: "Proxy",
    summary: "Pays a paid server for an agent, inside the owner's budget.",
    status: "Tested on a fork",
    readmeSurfaces: [SERVICES_ROW],
    evidenceEvents: ["Settled", "SessionAuthorized"],
    testFile: "test/fork/mcp.fork.test.ts",
  },
  {
    id: "wallet-mcp",
    name: "Wallet MCP",
    summary: "Lets an agent read its balance, budget and history. It cannot sign.",
    status: "Tested on a fork",
    readmeSurfaces: [SERVICES_ROW],
    evidenceEvents: ["SessionAuthorized"],
    testFile: "test/fork/mcp.fork.test.ts",
  },
];

export type EvidenceKey = Pick<EvidenceRow, "network" | "event">;

/** The events a component is missing a verified mainnet row for. */
export function missingEvidence(component: ComponentStatus, rows: readonly EvidenceKey[]): string[] {
  const mainnet = new Set(rows.filter((r) => r.network === "mainnet").map((r) => r.event));
  return component.evidenceEvents.filter((e) => !mainnet.has(e));
}

/** The status a badge may show. Live is shown only with a verified mainnet row for every event the component rests on. */
export function effectiveStatus(component: ComponentStatus, rows: readonly EvidenceKey[]): { status: Status; reason?: string } {
  if (component.status !== "Live") return { status: component.status };
  const missing = missingEvidence(component, rows);
  if (component.evidenceEvents.length === 0 || missing.length > 0) {
    return { status: "Not yet live", reason: `No verified mainnet row in docs/EVIDENCE.md for ${missing.join(", ") || "any event"}.` };
  }
  return { status: "Live" };
}

export const SITE_STATUSES = ["Deployed on QIE mainnet", "No mainnet record"] as const;
export type SiteStatus = (typeof SITE_STATUSES)[number];

/**
 * The badge the site shows. "Deployed on QIE mainnet" needs a verified mainnet row for the part itself: its deployment, or everything
 * that would make it Live. No row names a program that runs off the chain, so those parts say that the evidence file has no record.
 */
export function siteStatus(component: ComponentStatus, rows: readonly EvidenceKey[]): SiteStatus {
  const deployed = component.deployedBy !== undefined && rows.some((r) => r.network === "mainnet" && r.event === component.deployedBy);
  return deployed || effectiveStatus(component, rows).status === "Live" ? SITE_STATUSES[0] : SITE_STATUSES[1];
}

/** What mainnet rows show near a part that they do not name, said under its badge so that "no record" is not read as "nothing happened". */
export function siteNote(component: ComponentStatus, rows: readonly EvidenceKey[]): string | undefined {
  if (siteStatus(component, rows) === SITE_STATUSES[0]) return undefined;
  const settled = rows.some((r) => r.network === "mainnet" && r.event === "Settled");
  return component.id === "facilitator" && settled ? "Mainnet rows show settlements, not which program sent them." : undefined;
}

export const badgeClass = (status: Status): string =>
  status === "Live" ? "tag tag-success" : status === "Tested on a fork" ? "tag tag-info" : "tag";
