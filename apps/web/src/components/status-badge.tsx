// Where each part stands, as a badge. The badge takes the evidence rows and runs `siteStatus`, so it cannot say a part is on QIE mainnet
// without a verified mainnet row for it, whatever the typed list says. The contracts' card links their addresses on the explorer.
import { MAINNET, explorerAddressUrl } from "../lib/networks";
import { COMPONENTS, SITE_STATUSES, siteNote, siteStatus } from "../status";
import type { ComponentStatus, EvidenceKey } from "../status";
import { AddressChip } from "./ui/address-chip";

/** The mainnet addresses the evidence file and the explorer's record name: the router, and the vault it created. */
export type ContractAddresses = { router: string | null; vault: string | null };

export function StatusBadge({ component, rows }: { component: ComponentStatus; rows: readonly EvidenceKey[] }) {
  const status = siteStatus(component, rows);
  return (
    <span className={status === SITE_STATUSES[0] ? "tag tag-success" : "tag"} data-status={status}>
      {status}
    </span>
  );
}

export function StatusGrid({ rows, addresses, itemHeading: Name = "h3" }: { rows: readonly EvidenceKey[]; addresses?: ContractAddresses; itemHeading?: "h3" | "h4" }) {
  const listed = addresses ? ([["Router", addresses.router], ["Vault", addresses.vault]] as const).filter((a): a is readonly ["Router" | "Vault", string] => a[1] !== null) : [];
  return (
    <ul className="status-grid">
      {COMPONENTS.map((c) => (
        <li key={c.id} className="card card-solid status-item" data-component={c.id}>
          <div className="status-head">
            <Name className="status-name">{c.name}</Name>
            <StatusBadge component={c} rows={rows} />
          </div>
          <p className="muted">{c.summary}</p>
          {siteNote(c, rows) ? <p className="muted" data-testid="status-note">{siteNote(c, rows)}</p> : null}
          {c.id === "contracts" && listed.length > 0 && siteStatus(c, rows) === SITE_STATUSES[0] ? (
            <dl className="status-addresses" data-testid="status-addresses">
              {listed.map(([name, address]) => (
                <div key={name}>
                  <dt>{name}</dt>
                  <dd>
                    <AddressChip address={address} url={explorerAddressUrl(address, MAINNET)} label={`mainnet ${name.toLowerCase()} address`} />
                  </dd>
                </div>
              ))}
            </dl>
          ) : null}
        </li>
      ))}
    </ul>
  );
}
