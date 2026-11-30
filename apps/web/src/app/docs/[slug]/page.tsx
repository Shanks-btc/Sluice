import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DocsDrawer, DocsPager, DocsSidebar, Prose, Toc } from "../../../components/doc-view";
import { ProseEnhancer } from "../../../components/prose-enhancer";
import { docBySlug } from "../../../lib/content";
import { loadConfigFromProcess } from "../../../lib/config";
import { renderMarkdown } from "../../../lib/markdown";

type Params = { slug: string };

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const doc = docBySlug((await params).slug);
  return doc ? { title: doc.title } : { title: "Not found" };
}

export default async function DocPage({ params }: { params: Promise<Params> }) {
  const doc = docBySlug((await params).slug);
  if (!doc) notFound();
  const { repoUrl } = loadConfigFromProcess();
  const { html, headings } = renderMarkdown(doc.markdown, { source: doc.source, repoUrl });
  return (
    <div className="wrap docs-layout">
      <div className="docs-side">
        <DocsSidebar current={doc.slug} />
      </div>
      <div className="docs-main">
        <DocsDrawer current={doc.slug} />
        <p className="docs-source">
          <span className="tag tag-info">{doc.group}</span>
          <span className="muted">
            rendered from <span className="mono">{doc.source}</span>
          </span>
        </p>
        <Toc headings={headings} />
        <ProseEnhancer key={doc.slug}>
          <Prose html={html} source={doc.source} />
        </ProseEnhancer>
        <DocsPager current={doc.slug} />
      </div>
    </div>
  );
}
