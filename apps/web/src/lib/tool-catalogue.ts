// How the pages group the tools a tool server declares, for the filter chips. Names and prices always come from the server; this only says
// which group a name this repository's example tools use belongs to. Any other name is in "Other".
export type ToolCategory = "Risk" | "Prices" | "Contracts" | "Other";

const CATEGORIES: Readonly<Record<string, ToolCategory>> = { token_risk_check: "Risk", dex_quote: "Prices", contract_lookup: "Contracts" };

export const categoryOf = (name: string): ToolCategory => CATEGORIES[name] ?? "Other";

export type ToolFilter = "All" | ToolCategory;

/** The tools a chip and a search leave: the category if one is chosen, and the words typed anywhere in the name (spaces match underscores). */
export function filterTools<T extends { name: string }>(tools: readonly T[], filter: ToolFilter, query: string): T[] {
  const words = query.toLowerCase().split(/[\s_]+/).filter(Boolean);
  return tools.filter((t) => (filter === "All" || categoryOf(t.name) === filter) && words.every((w) => t.name.toLowerCase().includes(w)));
}

/** The chips to offer: All, then each category that has a tool, in a fixed order. */
export function categoriesOf(tools: ReadonlyArray<{ name: string }>): ToolFilter[] {
  const present = new Set(tools.map((t) => categoryOf(t.name)));
  return ["All", ...(["Risk", "Prices", "Contracts", "Other"] as const).filter((c) => present.has(c))];
}
