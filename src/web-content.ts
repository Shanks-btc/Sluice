// Builds the content the web app renders from the repository's own documents: the spec, the risks, the gas report, the design notes, the
// package READMEs, parts of the README and of the evidence file, the evidence rows, the founder wallet list and the README's status table. `pnpm web:content` writes it to
// apps/web/src/generated/content.json before every build, and a test fails if that file is out of date, so the site cannot drift
// from the repository.
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { parseStatusTable } from "./claims";
import { parseEvidenceStrict } from "./evidence";
import { FOUNDER_LIST_PATH, founderAddresses, ownRowCount, parseFounderList } from "./summary";
import { VAULT_RECORD_PATH, explorerShowsVault } from "./vault-record";
import { DOC_SOURCES, DRAFT_BANNER } from "../apps/web/src/lib/content-types";
import type { DocEntry, WebContent } from "../apps/web/src/lib/content-types";

export const CONTENT_PATH = "apps/web/src/generated/content.json";

const sha = (text: string): string => createHash("sha256").update(text).digest("hex");

/** The text of a "## Heading" section, heading included, up to the next "## ". */
export function sectionOf(markdown: string, heading: string): string {
  const lines = markdown.split("\n");
  const start = lines.findIndex((l) => l.trim() === `## ${heading}`);
  if (start === -1) throw new Error(`no section "${heading}"`);
  const end = lines.findIndex((l, i) => i > start && l.startsWith("## "));
  return lines.slice(start, end === -1 ? undefined : end).join("\n").trimEnd();
}

const lf = (text: string): string => text.replace(/\r\n/g, "\n");

/** A section's body, without its heading line. */
const bodyOf = (markdown: string, heading: string): string => sectionOf(markdown, heading).split("\n").slice(1).join("\n").trim();

/** The "How it works" page: the README's own section on a paid call, its opening, its numbered steps and what follows them, without the diagrams. */
export function howItWorksPage(readme: string): string {
  const body = bodyOf(lf(readme), "How it works");
  const opening = body.split("\n\n")[0] ?? "";
  const steps = body.indexOf("### One paid call");
  if (steps === -1) throw new Error('the README has no "One paid call" under "How it works"');
  return ["# How it works", "", opening, "", body.slice(steps).replace(/^### /gm, "## "), "", "The message formats and every check are in the [spec](docs/SPEC.md).", ""].join("\n");
}

/** The setup guide for an MCP client: the proxy README's section. Whether it was tried with real clients is said on the status page. */
export function connectClientPage(proxyReadme: string): string {
  return [
    "# Connect an MCP client: setup guide",
    "",
    "The payment proxy sits between an MCP client and a paid MCP server. The configurations below were written from the clients' documented formats.",
    "",
    "The status page says what has been tested.",
    "",
    sectionOf(lf(proxyReadme), "Use it from Claude Code and Cursor"),
  ].join("\n");
}

/** How evidence is recorded and what each claim does not show: the evidence file up to its tables. */
export function evidenceMethodPage(evidence: string): string {
  const method = lf(evidence).split(/^## Mainnet/m)[0] ?? "";
  return method.replace(/^# Evidence\n/, "# How evidence is recorded\n").trimEnd();
}

/** What the site shows for one document: some pages are made from a part of a file. */
function pageMarkdown(slug: string, group: string, text: string): string {
  if (slug === "how-it-works") return howItWorksPage(text);
  if (slug === "connect-a-client") return connectClientPage(text);
  if (slug === "evidence-method") return evidenceMethodPage(text);
  if (slug === "decisions") return lf(text).replace(/^# Decisions I made\n/, "# Design notes\n");
  // A legal draft carries a "Draft: not legal advice" block in the repository. The site's page for it does not show that block.
  return group === "Legal" ? lf(text).replace(DRAFT_BANNER, "") : text;
}

export function buildContent(root: string): WebContent {
  const read = (path: string): string => readFileSync(join(root, path), "utf8");
  const readme = read("README.md");
  const rows = parseStatusTable(readme);
  if (!rows) throw new Error("the README has no status table");
  const clients = rows.find((r) => r.surface === "Use from Claude Code and Cursor");
  if (!clients) throw new Error("the README's status table has no row for Claude Code and Cursor");

  const docs: DocEntry[] = DOC_SOURCES.map((d) => {
    const text = read(d.source);
    return { ...d, sha256: sha(text), markdown: pageMarkdown(d.slug, d.group, text) };
  });

  const evidenceText = read("docs/EVIDENCE.md");
  const evidenceRows = parseEvidenceStrict(evidenceText); // every table must carry the Network column, so a row cannot be read as another chain's
  const founderWallets = JSON.parse(read(FOUNDER_LIST_PATH)) as unknown;
  const founders = founderAddresses(parseFounderList(founderWallets)); // a list that cannot be read stops the build: no count is shown unfiltered
  // The idea, as the README states it: the paragraph that begins with its first words.
  const description = lf(readme).split("\n").find((l) => l.startsWith("Payment middleware")) ?? "";

  return {
    schema: 1,
    docs,
    evidence: {
      rows: evidenceRows,
      mainnet: evidenceRows.filter((r) => r.network === "mainnet").length,
      testnet: evidenceRows.filter((r) => r.network === "testnet").length,
      own: { mainnet: ownRowCount(evidenceRows, "mainnet", founders), testnet: ownRowCount(evidenceRows, "testnet", founders) },
      sha256: sha(evidenceText),
    },
    founderWallets,
    ownAddresses: [...founders].sort(),
    readme: { description, statusRows: rows.map((r) => ({ surface: r.surface, status: r.status, evidence: r.evidence })), clientStatus: clients.status },
    snippets: { wrapTool: read("apps/web/snippets/wrap-tool.ts") },
    vault: explorerShowsVault(existsSync(join(root, VAULT_RECORD_PATH)) ? read(VAULT_RECORD_PATH) : undefined),
  };
}

export const serialize = (content: WebContent): string => `${JSON.stringify(content, null, 2)}\n`;
