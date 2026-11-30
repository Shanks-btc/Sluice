"use client";
// Filter chips: a row of buttons of which one is pressed. Each is a real button with aria-pressed, so Tab reaches every one; the left and
// right arrows also move along the row.
import type { KeyboardEvent } from "react";

export type ChipOption<T extends string> = { value: T; label: string; count?: number };

export function ChipGroup<T extends string>({ label, options, value, onChange, testid }: { label: string; options: ReadonlyArray<ChipOption<T>>; value: T; onChange: (value: T) => void; testid?: string }) {
  const onKey = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    const buttons = [...(e.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>("button") ?? [])];
    const at = buttons.indexOf(e.currentTarget);
    if (at < 0 || buttons.length === 0) return;
    e.preventDefault();
    buttons[(at + (e.key === "ArrowRight" ? 1 : buttons.length - 1)) % buttons.length]?.focus();
  };
  return (
    <div className="chips" role="group" aria-label={label} data-testid={testid}>
      {options.map((o) => (
        <button key={o.value} type="button" className="chip" aria-pressed={value === o.value} onClick={() => onChange(o.value)} onKeyDown={onKey} data-chip={o.value}>
          {o.label}
          {o.count !== undefined ? <span className="chip-count">{o.count}</span> : null}
        </button>
      ))}
    </div>
  );
}
