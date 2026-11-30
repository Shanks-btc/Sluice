// One priced tool, as a card: its group, name, price in QUSDC, who is paid, how many of its calls have settled where that was read, a limit
// where there is a real one to show, and a state badge. With `select` the whole card is a radio button: one tool of the group is chosen.
import { useId } from "react";
import type { ReactNode } from "react";
import { shortAddress } from "../../lib/format";
import { tagClass } from "./pill";
import type { Tone } from "./pill";

export type ToolCardProps = {
  name: string;
  /** The tool's price as the tool server states it, in QUSDC. */
  price: string;
  /** The address paid for the tool. */
  builder?: string;
  category?: string;
  /** Settled calls, when something that was read says so. `note` says what was counted. */
  settled?: { count: number; note: string };
  status?: { label: string; tone: Tone };
  /** A real limit and how much of it is used, drawn under the figures. */
  meter?: ReactNode;
  select?: { group: string; checked: boolean; onSelect: () => void };
};

export function ToolCard({ name, price, builder, category, settled, status, meter, select }: ToolCardProps) {
  const id = useId();
  const body = (
    <>
      <span className="tool-card-top">
        <span className="tool-card-category">{category ?? "Tool"}</span>
        {status ? <span className={tagClass(status.tone)}>{status.label}</span> : null}
      </span>
      <span className="tool-card-name mono" aria-hidden={select ? true : undefined}>
        {name}
      </span>
      <span className="tool-card-price" aria-hidden={select ? true : undefined}>
        <span className="tool-card-amount">{price}</span> <span className="tool-card-unit">QUSDC a call</span>
      </span>
      <span className="tool-card-facts" id={`${id}-facts`}>
        {builder ? (
          <span>
            <span className="muted">Paid to</span> <span className="mono" title={builder}>{shortAddress(builder)}</span>
          </span>
        ) : null}
        {settled ? (
          <span>
            <span className="muted">{settled.note}</span> <span className="mono">{settled.count}</span>
          </span>
        ) : null}
      </span>
      {meter}
    </>
  );
  if (!select) {
    return (
      <article className="tool-card" data-testid="tool-card">
        {body}
      </article>
    );
  }
  return (
    <label className={select.checked ? "tool-card tool-card-select tool-card-chosen" : "tool-card tool-card-select"} data-testid="tool-card">
      <input type="radio" name={select.group} value={name} checked={select.checked} onChange={select.onSelect} aria-labelledby={`${id}-name`} aria-describedby={`${id}-facts`} />
      <span className="sr-only" id={`${id}-name`}>
        {name}: {price} QUSDC
      </span>
      {body}
    </label>
  );
}
