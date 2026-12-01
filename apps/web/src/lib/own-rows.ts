// The footnote under a list of evidence rows: how many of them are the project's own, by the published wallet list. A row about a listed
// wallet shows that something happened on the chain, not that anyone else used Sluice. Each page with rows says it once, under them.

/** The footnote, or nothing when there is no row or no row is the project's own. It says "these" only while every row is. */
export function ownFootnote(total: number, own: number): string {
  if (total === 0 || own === 0) return "";
  if (own === total) return "These are transactions from the project's own wallets.";
  return `${own} of these ${total} records ${own === 1 ? "is" : "are"} from the project's own wallets.`;
}

/** How many of these rows have a Who address on the list, whatever its letter case. */
export const countOwn = (rows: ReadonlyArray<{ who: string }>, ownAddresses: readonly string[]): number => rows.filter((r) => ownAddresses.includes(r.who.toLowerCase())).length;
