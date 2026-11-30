// A legal document's page body: the repository's draft, rendered, without the "Draft: not legal advice" block that is for people reading the
// repository (src/web-content.ts strips it when the content is built), with a list of its sections beside it. The text is the document's,
// unchanged. A plain component, so a test can render it.
import { docBySlug } from "../lib/content";
import { renderMarkdown } from "../lib/markdown";
import { Prose } from "./doc-view";
import { ProseEnhancer } from "./prose-enhancer";
import { PageToc } from "./ui/page-toc";

export function LegalDoc({ slug, repoUrl }: { slug: string; repoUrl: string | null }) {
  const doc = docBySlug(slug);
  if (!doc) return null;
  const { html, headings } = renderMarkdown(doc.markdown, { source: doc.source, repoUrl });
  return (
    <div className="wrap legal">
      <PageToc items={headings.filter((h) => h.depth === 2).map((h) => ({ id: h.id, text: h.text }))} />
      <div className="legal-main">
        <ProseEnhancer key={slug}>
          <Prose html={html} source={doc.source} />
        </ProseEnhancer>
      </div>
    </div>
  );
}
