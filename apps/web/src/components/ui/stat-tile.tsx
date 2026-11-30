// One figure with its name and a line about it. The figure is whatever was read: a page passes words, not a zero, when nothing was.
import type { ReactNode } from "react";

export function StatTile({ label, value, note, testid, small = false }: { label: string; value: ReactNode; note?: ReactNode; testid?: string; small?: boolean }) {
  return (
    <div className="card card-solid stat">
      <span className="stat-label">{label}</span>
      <span className={small ? "stat-value stat-small" : "stat-value"} data-testid={testid}>
        {value}
      </span>
      {note ? <span className="stat-note">{note}</span> : null}
    </div>
  );
}
