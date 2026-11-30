import type { Metadata } from "next";
import { PageHead } from "../../components/page-head";
import { StatusGrid } from "../../components/status-badge";
import { StatusView } from "../../components/status-view";
import { content } from "../../lib/content";
import { readStatusCached } from "../../lib/service-status-server";

export const metadata: Metadata = {
  title: "Status",
  description: "Whether the facilitator, the tool server and the QIE nodes this site depends on are working, read from the services themselves.",
};

export const dynamic = "force-dynamic";

export default async function StatusPage() {
  const status = await readStatusCached();
  return (
    <>
      <PageHead eyebrow="Status" title="Is it working?">
        <p>
          Read live from the facilitator, tool server and QIE nodes. Also at <a className="link" href="/api/status">/api/status</a>.
        </p>
      </PageHead>
      <div className="wrap stack gap-xl page-body">
        <StatusView status={status} />
        <section className="stack" aria-labelledby="parts-title">
          <h2 id="parts-title" className="h-section">Where each part stands</h2>
          <StatusGrid rows={content.evidence.rows} />
          <p className="muted">A badge says Live only when the evidence file holds a verified mainnet row for it.</p>
          <p className="muted">&quot;Tested on a fork&quot; means a test ran it against a local copy of QIE mainnet.</p>
        </section>
      </div>
    </>
  );
}
