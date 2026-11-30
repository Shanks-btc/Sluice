"use client";
// Tabs, as the ARIA pattern has them: one tab stop in the row, the arrows (and Home and End) move between tabs, and the chosen tab's panel
// is the one shown. Every panel is in the page, the others hidden, so what a panel holds keeps its state while another is shown.
import { useId, useState } from "react";
import type { KeyboardEvent, ReactNode } from "react";
import { Icon } from "./icons";
import type { IconName } from "./icons";

export type TabItem = { id: string; label: string; icon?: IconName; panel: ReactNode };

export function Tabs({ label, items, initial, testPrefix = "", testid, className }: { label: string; items: readonly TabItem[]; initial?: string; testPrefix?: string; testid?: string; className?: string }) {
  const [active, setActive] = useState<string>(initial ?? items[0]?.id ?? "");
  const base = useId();
  const ids = (tab: string) => ({ tab: `${base}-tab-${tab}`, panel: `${base}-panel-${tab}` });

  const onKey = (e: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const last = items.length - 1;
    const next = e.key === "ArrowRight" ? (index === last ? 0 : index + 1) : e.key === "ArrowLeft" ? (index === 0 ? last : index - 1) : e.key === "Home" ? 0 : e.key === "End" ? last : undefined;
    if (next === undefined) return;
    e.preventDefault();
    const tab = items[next]!.id;
    setActive(tab);
    document.getElementById(ids(tab).tab)?.focus();
  };

  return (
    <div className={className ? `tabbed ${className}` : "tabbed"}>
      <div role="tablist" aria-label={label} className="tabs" data-testid={testid}>
        {items.map((t, i) => (
          <button
            key={t.id}
            id={ids(t.id).tab}
            role="tab"
            type="button"
            aria-selected={active === t.id}
            aria-controls={ids(t.id).panel}
            tabIndex={active === t.id ? 0 : -1}
            className={active === t.id ? "tab tab-active" : "tab"}
            onClick={() => setActive(t.id)}
            onKeyDown={(e) => onKey(e, i)}
            data-testid={`${testPrefix}tab-${t.id}`}
          >
            {t.icon ? <Icon name={t.icon} size={18} /> : null}
            {t.label}
          </button>
        ))}
      </div>
      {items.map((t) => (
        <div key={t.id} role="tabpanel" id={ids(t.id).panel} aria-labelledby={ids(t.id).tab} hidden={active !== t.id} data-testid={`${testPrefix}panel-${t.id}`}>
          {t.panel}
        </div>
      ))}
    </div>
  );
}
