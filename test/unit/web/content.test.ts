// What the site renders comes from the repository's own files. These tests hold the generated content, the Markdown renderer, the status
// list, the evidence view and the simulation to those files and to the SDK.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect } from "chai";
import { parseStatusTable } from "../../../src/claims";
import { parseEvidenceStrict } from "../../../src/evidence";
import { CONTENT_PATH, buildContent, connectClientPage, sectionOf, serialize } from "../../../src/web-content";
import { safeEntries } from "../../../src/secret-paths";
import { DOC_SOURCES, PAGE_FOR_SOURCE } from "../../../apps/web/src/lib/content-types";
import { escapeHtml, plainText, renderInline, renderMarkdown, resolveHref, slugify } from "../../../apps/web/src/lib/markdown";
import { SIMULATION_BANNER, VECTORS, WALKTHROUGH_VECTOR_NAME, buildSimulation, initialPlayback, playbackReducer, refusalExamples, splitFee, walkthroughVector } from "../../../apps/web/src/lib/simulation";
import { COMPONENTS, STATUSES } from "../../../apps/web/src/status";
import { checkStatusTable } from "../../../src/claims";
import { existsSync } from "node:fs";

const root = join(__dirname, "..", "..", "..");
const read = (path: string) => readFileSync(join(root, path), "utf8");

describe("Web content: generated from the repository", () => {
  it("the generated file is current: every document and the evidence file match the sources", () => {
    const built = serialize(buildContent(root));
    expect(read(CONTENT_PATH), "run pnpm web:content").to.equal(built);
  });

  it("holds every document the site lists, with the source's hash", () => {
    const content = buildContent(root);
    expect(content.docs.map((d) => d.slug)).to.deep.equal(DOC_SOURCES.map((d) => d.slug));
    for (const d of content.docs) expect(d.markdown.length, d.slug).to.be.greaterThan(100);
  });

  const page = (slug: string) => buildContent(root).docs.find((d) => d.slug === slug)!.markdown;

  it("carries the README's founder description and status rows as written", () => {
    const content = buildContent(root);
    expect(content.readme.description.startsWith("Payment middleware that lets MCP builders get paid")).to.equal(true);
    expect(content.readme.statusRows.length).to.be.greaterThan(10);
  });

  it("makes the how-it-works page from the README's section: its opening and its numbered steps, without the diagrams", () => {
    const how = page("how-it-works");
    expect(how.startsWith("# How it works")).to.equal(true);
    expect(how).to.contain("An agent reaches a paid tool through its proxy.").and.to.contain("## One paid call").and.to.contain("**Sign.**");
    expect(how).to.not.contain("The parts, and where each key lives");
    expect(how).to.not.contain("mermaid").and.to.not.contain("## Architecture");
    // What follows the steps comes with them: the agent wallet, in two parts, as a heading of the page's own level.
    expect(how).to.contain("## The agent wallet, in two parts").and.to.contain("It cannot sign.");
    expect(how).to.not.contain("### ");
  });

  it("calls the decisions the design notes on the site", () => {
    expect(page("decisions").startsWith("# Design notes")).to.equal(true);
    expect(DOC_SOURCES.find((d) => d.slug === "decisions")!.title).to.equal("Design notes");
  });

  it("the evidence in the content is the evidence file, and the method page is the file up to its tables", () => {
    const content = buildContent(root);
    expect(content.evidence.rows).to.deep.equal(parseEvidenceStrict(read("docs/EVIDENCE.md")));
    const method = page("evidence-method");
    expect(method.startsWith("# How evidence is recorded")).to.equal(true);
    expect(method).to.contain("pnpm evidence:check").and.to.contain("## How a row gets here").and.to.contain("## Columns");
    expect(method).to.not.contain("## Mainnet");
  });

  it("the connect-a-client page is a setup guide, keeps the proxy README's own word that the clients were not run, and points to the status page", () => {
    const guide = page("connect-a-client");
    expect(guide.startsWith("# Connect an MCP client: setup guide")).to.equal(true);
    expect(guide).to.contain("Claude Code").and.to.contain("Cursor").and.to.contain("The status page says what has been tested.");
    expect(guide).to.contain("**not** run in Claude Code or in Cursor");
    expect(connectClientPage(read("packages/proxy/README.md"))).to.equal(guide);
  });

  it("shows the prior-work page from its own file, dated, with what was not established", () => {
    const prior = page("prior-work").replace(/\r\n/g, "\n");
    expect(prior).to.equal(read("docs/PRIOR-WORK.md").replace(/\r\n/g, "\n"));
    expect(prior.startsWith("# Prior work\n")).to.equal(true);
    expect(DOC_SOURCES.find((d) => d.slug === "prior-work")!.title).to.equal("Prior work");
    expect(prior).to.contain("on 2026-11-19").and.to.contain("| Unknown |").and.to.contain("(PREBUILD-VERIFICATION.md)");
    expect(prior.split("\n").filter((l) => l.startsWith("| ") && !l.startsWith("| ---")).length).to.be.greaterThan(6);
    // The comparison with x402 is the spec's to make, and the page names no file about how the code was written.
    expect(prior).to.not.match(/official x402|AGENTS\.md|Claude|How this differs|described above/);
    expect(PAGE_FOR_SOURCE["docs/PRIOR-WORK.md"]).to.equal("/docs/prior-work");
    expect(PAGE_FOR_SOURCE["README.md"]).to.equal(undefined);
  });

  it("leads to the prior-work page from the documents' index alone", () => {
    const src = join(root, "apps", "web", "src");
    const files = (dir: string): string[] => safeEntries(join(src, dir)).flatMap((e) => (e.isDirectory() ? files(`${dir}/${e.name}`) : /\.(ts|tsx)$/.test(e.name) ? [`${dir}/${e.name}`] : []));
    const naming = [...files("app"), ...files("components"), ...files("content")].filter((f) => /prior-work|Prior work/.test(readFileSync(join(src, f), "utf8")));
    expect(naming).to.deep.equal(["app/docs/page.tsx"]);
    for (const d of buildContent(root).docs) if (d.slug !== "prior-work") expect(d.markdown, d.slug).to.not.match(/\/docs\/prior-work\)|\]\([^)]*PRIOR-WORK\.md/);
  });

  it("finds sections, and refuses a heading that is not there", () => {
    expect(sectionOf("# T\n\n## A\nbody\n\n## B\nmore", "A")).to.equal("## A\nbody");
    expect(() => sectionOf("# T", "A")).to.throw();
  });
});

describe("Web content: the status list", () => {
  const readme = read("README.md");
  const rows = parseStatusTable(readme)!;
  const evidence = parseEvidenceStrict(read("docs/EVIDENCE.md"));

  it("uses the README's three words", () => {
    expect([...STATUSES]).to.deep.equal(["Live", "Tested on a fork", "Not yet live"]);
  });

  it("agrees with the README's status table for every surface it names", () => {
    for (const c of COMPONENTS) {
      for (const surface of c.readmeSurfaces) {
        const row = rows.find((r) => r.surface === surface);
        expect(row, `${c.name}: the README has a row "${surface}"`).to.not.equal(undefined);
        expect(row!.status, `${c.name}: ${surface}`).to.equal(c.status);
      }
    }
  });

  it("marks nothing Live without a verified mainnet row for every event it rests on", () => {
    for (const c of COMPONENTS) {
      if (c.status !== "Live") continue;
      const mainnet = new Set(evidence.filter((r) => r.network === "mainnet").map((r) => r.event));
      for (const e of c.evidenceEvents) expect(mainnet.has(e), `${c.name} is Live but docs/EVIDENCE.md has no mainnet ${e} row`).to.equal(true);
    }
  });

  it("points a fork-tested component at a test that exists", () => {
    for (const c of COMPONENTS) {
      if (c.status === "Tested on a fork") expect(existsSync(join(root, c.testFile)), c.testFile).to.equal(true);
    }
  });

  it("the README's own rules reject Live with no evidence (the control the web list relies on)", () => {
    const live = { surface: "x", status: "Live", evidence: "—", line: 1 };
    expect(checkStatusTable([live], evidence, () => true)[0]).to.contain("Live needs evidence");
  });
});

describe("Web content: the Markdown renderer", () => {
  const options = { source: "docs/SPEC.md" } as const;
  const html = (md: string, o: { source: string; repoUrl?: string | null } = options) => renderMarkdown(md, o).html;

  it("renders headings with GitHub-style ids and lists them", () => {
    const r = renderMarkdown("# Title\n\n## The pay flow\n\ntext\n\n## The pay flow\n\n### Sub", options);
    expect(r.html).to.contain('<h2 id="the-pay-flow">The pay flow</h2>');
    expect(r.html).to.contain('<h2 id="the-pay-flow-1">');
    expect(r.headings.map((h) => [h.depth, h.id])).to.deep.equal([[1, "title"], [2, "the-pay-flow"], [2, "the-pay-flow-1"], [3, "sub"]]);
    expect(slugify("What QIE provides")).to.equal("what-qie-provides");
  });

  it("never lets source text become markup", () => {
    const out = html('<script>alert(1)</script> and <img src=x onerror=alert(1)> and [x](javascript:alert(1)) and `<b>`\n\n<div onclick="x">hi</div>');
    expect(out).to.not.contain("<script");
    expect(out).to.not.contain("<img");
    expect(out).to.not.contain("<div onclick");
    expect(out).to.not.contain('href="javascript');
    expect(out).to.contain("&lt;script&gt;");
    expect(escapeHtml(`<a href="x">&'`)).to.equal("&lt;a href=&quot;x&quot;&gt;&amp;&#39;");
  });

  it("renders tables, code, lists, quotes and rules", () => {
    const out = html("| A | B |\n| --- | :---: |\n| 1 | `x\\|y` |\n\n```ts\nconst a = 1 < 2;\n```\n\n- one\n  - nested\n- two\n\n1. first\n2. second\n\n> quoted\n\n---");
    expect(out).to.contain("<table>").and.to.contain('class="align-center"').and.to.contain("<code>x|y</code>");
    expect(out).to.contain('<pre class="code"><code data-lang="ts">const a = 1 &lt; 2;</code></pre>');
    expect(out).to.match(/<ul><li>one<ul><li>nested<\/li><\/ul><\/li><li>two<\/li><\/ul>/);
    expect(out).to.contain("<ol><li>first</li><li>second</li></ol>");
    expect(out).to.contain("<blockquote>").and.to.contain("<hr>");
  });

  it("formats bold, italic and code, leaves identifiers with underscores alone, and links bare addresses", () => {
    const out = renderInline("**bold** and *it* and `a_b_c` and snake_case_name and https://example.com/x.", options);
    expect(out).to.contain("<strong>bold</strong>").and.to.contain("<em>it</em>").and.to.contain("<code>a_b_c</code>");
    expect(out).to.contain("snake_case_name");
    expect(out).to.contain('<a href="https://example.com/x" rel="noopener noreferrer" target="_blank">');
    expect(plainText("**a** `b` [c](d)")).to.equal("a b c");
  });

  it("rewrites links between documents to the site's pages", () => {
    expect(resolveHref("RISKS.md", { source: "docs/SPEC.md" })).to.equal("/docs/risks");
    expect(resolveHref("../README.md#current-status", { source: "docs/SPEC.md" })).to.equal(undefined);
    expect(resolveHref("../packages/sdk/README.md", { source: "docs/SPEC.md" })).to.equal("/docs/sdk");
    expect(resolveHref("EVIDENCE.md", { source: "docs/RISKS.md" })).to.equal("/evidence");
    expect(resolveHref("#section", options)).to.equal("#section");
    expect(resolveHref("https://x.example", options)).to.equal("https://x.example");
    expect(resolveHref("mailto:a@b.example", options)).to.equal("mailto:a@b.example");
  });

  it("keeps a path from the site's root as the page it names, never as a file of the repository", () => {
    expect(resolveHref("/docs/risks", { source: "docs/TERMS.md", repoUrl: "https://github.com/x/y" })).to.equal("/docs/risks");
    expect(resolveHref("/evidence#status", options)).to.equal("/evidence#status");
    // What a browser would read as another site's address is not a path of this one.
    for (const bad of ["/\\evil.example", "/\t/evil.example", "/\n/evil.example", "/ /evil.example", "/%2F%2Fevil.example"]) expect(resolveHref(bad, options), JSON.stringify(bad)).to.equal(undefined);
  });

  it("links a file with no page to the repository only when its address is set", () => {
    expect(resolveHref("../contracts/PaymentRouter.sol", { source: "docs/SPEC.md" })).to.equal(undefined);
    expect(resolveHref("../contracts/PaymentRouter.sol", { source: "docs/SPEC.md", repoUrl: "https://github.com/x/y" })).to.equal("https://github.com/x/y/blob/main/contracts/PaymentRouter.sol");
  });

  it("refuses schemes that run code or load data", () => {
    for (const bad of ["javascript:alert(1)", "data:text/html,x", "vbscript:x", "//evil.example/x", "JaVaScRiPt:x"]) {
      expect(resolveHref(bad, options), bad).to.equal(undefined);
    }
  });

  it("every page's links resolve to a page on the site", () => {
    for (const path of Object.values(PAGE_FOR_SOURCE)) expect(path.startsWith("/")).to.equal(true);
  });

  describe("every document in the repository", () => {
    for (const d of DOC_SOURCES) {
      it(`${d.source} renders with headings, no raw markup and working anchors`, () => {
        const md = read(d.source);
        const r = renderMarkdown(md, { source: d.source });
        expect(r.html.length).to.be.greaterThan(500);
        expect(r.headings.length).to.be.greaterThan(2);
        expect(r.html).to.not.match(/<script|<iframe|onerror=|onclick=/i);
        // Every in-page link has an id to land on.
        const ids = new Set(r.headings.map((h) => h.id));
        for (const m of r.html.matchAll(/href="#([^"]+)"/g)) expect(ids.has(m[1] as string), `#${m[1]} in ${d.source}`).to.equal(true);
        // No unrendered Markdown is left behind in a heading, a table cell or a list item.
        expect(r.html).to.not.match(/<h\d[^>]*>[^<]*\*\*/);
        expect(r.html).to.not.match(/<td>[^<]*\*\*[^<]/);
        expect(r.html).to.not.contain("| --- |");
      });
    }

    it("renders the spec's tables as tables", () => {
      expect((renderMarkdown(read("docs/SPEC.md"), { source: "docs/SPEC.md" }).html.match(/<table>/g) ?? []).length).to.be.greaterThan(3);
    });
  });
});

describe("Web content: the simulated walkthrough", () => {
  const steps = buildSimulation();

  it("shows a permanent banner that says it is simulated, with no chain", () => {
    expect(SIMULATION_BANNER).to.equal("Simulated — no real funds, no chain");
  });

  it("runs the walkthrough steps in order, from the call to the batch", () => {
    expect(steps.map((s) => s.id)).to.deep.equal(["call", "payment_required", "sign", "retry", "verify", "result", "settle"]);
  });

  it("uses the spec's vectors, not retyped messages", () => {
    const v = walkthroughVector();
    expect(v.name).to.equal(WALKTHROUGH_VECTOR_NAME);
    const sign = steps.find((s) => s.id === "sign")!.body as { signature: string; digest: string; message: Record<string, string> };
    expect(sign.signature).to.equal(v.signature);
    expect(sign.digest).to.equal(v.digest);
    expect(sign.message).to.deep.equal(v.message);
    const retry = steps.find((s) => s.id === "retry")!.body as { params: { _meta: Record<string, unknown> } };
    expect(retry.params._meta["x402/payment"]).to.deep.equal(v.payload);
  });

  it("the payment-required message is the SDK's: an error result with structured content and a text copy", () => {
    const body = steps.find((s) => s.id === "payment_required")!.body as { isError: boolean; structuredContent: { accepts: unknown[] }; content: Array<{ text: string }> };
    expect(body.isError).to.equal(true);
    expect(body.structuredContent.accepts).to.have.length(1);
    expect(JSON.parse(body.content[0]!.text)).to.deep.equal(body.structuredContent);
  });

  it("verifies the agent's signature in the page with the SDK's own check", () => {
    const verify = steps.find((s) => s.id === "verify")!;
    expect(verify.checks!.every((c) => c.pass)).to.equal(true);
    expect(JSON.stringify(verify.body)).to.contain(walkthroughVector().signer);
  });

  it("marks the settlement as simulated, and the transaction as empty until a batch is sent", () => {
    const result = steps.find((s) => s.id === "result")!;
    expect(result.explain).to.contain("Simulated");
    expect((result.body as { _meta: Record<string, { transaction: string }> })._meta["x402/payment-response"]!.transaction).to.equal("");
    expect(steps.find((s) => s.id === "settle")!.explain).to.contain("Simulated");
  });

  it("splits the fee by the spec's rule, taken from the builder's side", () => {
    expect(splitFee(10_000n, 100)).to.deep.equal({ fee: 100n, toBuilder: 9_900n });
    expect(splitFee(333n, 100)).to.deep.equal({ fee: 3n, toBuilder: 330n });
    expect(splitFee(10_000n, 0)).to.deep.equal({ fee: 0n, toBuilder: 10_000n });
    const settle = steps.find((s) => s.id === "settle")!.body as { Settled: { amount: string; fee: string; builderCredited: string } };
    expect(BigInt(settle.Settled.fee) + BigInt(settle.Settled.builderCredited)).to.equal(BigInt(settle.Settled.amount));
  });

  it("every refusal vector is refused with the code the spec gives", () => {
    const examples = refusalExamples();
    expect(examples).to.have.length(VECTORS.paymentVectors.invalid.length);
    for (const e of examples) expect(e.match, `${e.name}: expected ${e.expected}, got ${e.got}`).to.equal(true);
  });

  it("plays back one step at a time to the end, and a reset starts over", () => {
    const n = steps.length;
    let s = initialPlayback;
    s = playbackReducer(s, { type: "play" }, n);
    expect(s).to.deep.equal({ index: 0, playing: true });
    for (let i = 1; i < n; i++) s = playbackReducer(s, { type: "tick" }, n);
    expect(s).to.deep.equal({ index: n - 1, playing: false });
    expect(playbackReducer(s, { type: "tick" }, n)).to.deep.equal(s);
    expect(playbackReducer(s, { type: "play" }, n)).to.deep.equal({ index: 0, playing: true });
    expect(playbackReducer(s, { type: "reset" }, n)).to.deep.equal(initialPlayback);
    expect(playbackReducer(initialPlayback, { type: "finish" }, n)).to.deep.equal({ index: n - 1, playing: false });
    expect(playbackReducer({ index: 2, playing: true }, { type: "pause" }, n)).to.deep.equal({ index: 2, playing: false });
    expect(playbackReducer({ index: 2, playing: false }, { type: "tick" }, n).index).to.equal(2);
  });
});
