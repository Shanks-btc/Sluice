"use client";
// Choosing a tool: the tools the tool server declares, as cards of which one is chosen, with chips and a search box that only filter what is
// shown here. Names, prices and the payee come from the server; the count of settled calls is of those this page has seen settle.
import { useId, useState } from "react";
import type { ToolListing } from "../lib/paid-call";
import { categoriesOf, categoryOf, filterTools } from "../lib/tool-catalogue";
import type { ToolFilter } from "../lib/tool-catalogue";
import { Button } from "./ui/button";
import { ChipGroup } from "./ui/chip";
import { EmptyState } from "./ui/empty-state";
import { Icon } from "./ui/icons";
import { ToolCard } from "./ui/tool-card";

export function ToolPicker({ tools, payee, selected, onSelect, settled }: { tools: readonly ToolListing[]; payee: string; selected: string; onSelect: (name: string) => void; settled: Readonly<Record<string, number>> }) {
  const [filter, setFilter] = useState<ToolFilter>("All");
  const [query, setQuery] = useState("");
  const base = useId();
  const shown = filterTools(tools, filter, query);
  const clear = () => {
    setFilter("All");
    setQuery("");
  };
  return (
    <div className="stack">
      <div className="picker-controls">
        <ChipGroup label="Tool category" options={categoriesOf(tools).map((c) => ({ value: c, label: c }))} value={filter} onChange={setFilter} testid="tool-chips" />
        <div className="search">
          <Icon name="search" size={18} />
          <label className="sr-only" htmlFor={`${base}-search`}>
            Search the tools
          </label>
          <input id={`${base}-search`} type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search tools" autoComplete="off" spellCheck={false} data-testid="tool-search" />
        </div>
      </div>
      <div className="tool-grid" role="radiogroup" aria-label="Tool" data-testid="tool-select">
        {shown.map((t) => (
          <ToolCard
            key={t.name}
            name={t.name}
            price={t.price}
            builder={payee}
            category={categoryOf(t.name)}
            settled={{ count: settled[t.name] ?? 0, note: "Settled on this page" }}
            status={selected === t.name ? { label: "Chosen", tone: "success" } : { label: "Priced", tone: "info" }}
            select={{ group: `${base}-tool`, checked: selected === t.name, onSelect: () => onSelect(t.name) }}
          />
        ))}
      </div>
      {shown.length === 0 ? (
        <EmptyState title="No tool matches" icon="search" testid="tool-no-match">
          <Button variant="soft" size="sm" onClick={clear}>
            Show every tool
          </Button>
        </EmptyState>
      ) : null}
      {selected && !shown.some((t) => t.name === selected) ? (
        <p className="muted" role="status">
          The chosen tool is <span className="mono">{selected}</span>. The filter hides its card.
        </p>
      ) : null}
    </div>
  );
}
