import type { Metadata } from "next";
import { PageHead } from "../../components/page-head";
import { StatusSection } from "../../components/status-section";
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
        <StatusSection status={status} />
      </div>
    </>
  );
}
