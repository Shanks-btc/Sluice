"use client";
// One network's rows, with chips that show the rows of one claim type. The chips only choose what is shown: every row is in the page when
// it arrives, in the order of the file, and "All" is chosen. On a narrow screen each row is a card.
import { useState } from "react";
import type { EvidenceRow } from "../../../../src/evidence";
import { claimParts, claimTypes } from "../lib/evidence-stats";
import { shortAddress } from "../lib/format";
import { MAINNET, explorerTxUrl } from "../lib/networks";
import { ChipGroup } from "./ui/chip";
import { TxLink } from "./ui/tx-link";

const ALL = "all";

export function EvidenceRows({ network, rows }: { network: "mainnet" | "testnet"; rows: readonly EvidenceRow[] }) {
  const [claim, setClaim] = useState<string>(ALL);
  const types = claimTypes(rows);
  const shown = claim === ALL ? rows : rows.filter((r) => claimParts(r).type === claim);
  return (
    <div className="stack">
      {types.length > 1 ? (
        <ChipGroup
          label={`Show ${network} rows by claim type`}
          options={[{ value: ALL, label: "All", count: rows.length }, ...types.map((t) => ({ value: t.type, label: t.type, count: t.count }))]}
          value={claim}
          onChange={setClaim}
          testid={`evidence-${network}-chips`}
        />
      ) : null}
      <p className="sr-only" role="status">
        {shown.length === rows.length ? "" : `Showing ${shown.length} of ${rows.length} rows.`}
      </p>
      <div className="table-wrap">
        <table className="table evidence-table">
          <thead>
            <tr>
              <th>Date (UTC)</th>
              <th>Event</th>
              <th>Transaction</th>
              <th>Block</th>
              <th>Contract</th>
              <th className="right">Amount (QUSDC)</th>
              <th>Who</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((r) => (
              <tr key={`${r.hash}-${r.event}-${r.claim ?? ""}-${r.who}-${r.amount}`}>
                <td data-label="Date (UTC)">
                  <time className="num" dateTime={r.date}>{r.date}</time>
                </td>
                <td data-label="Event">
                  <span className="event-cell">
                    <span>{r.event}</span>
                    {r.claim ? <span className="tag">{claimParts(r).type}</span> : null}
                    {r.claim && claimParts(r).detail ? <span className="claim-detail">{claimParts(r).detail}</span> : null}
                  </span>
                </td>
                <td data-label="Transaction">
                  <TxLink hash={r.hash} url={network === "mainnet" ? explorerTxUrl(r.hash, MAINNET) : undefined} />
                </td>
                <td data-label="Block" className="num">{r.block}</td>
                <td data-label="Contract" className="address">{shortAddress(r.contract)}</td>
                <td data-label="Amount" className="right amount">{r.amount}</td>
                <td data-label="Who" className="address">{shortAddress(r.who)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
