// A transaction's hash, shortened: a link to the explorer where there is one (the caller decides, from the network), and plain text where
// there is not.
import { shortHash } from "../../lib/format";

export function TxLink({ hash, url }: { hash: string; url?: string }) {
  return url ? (
    <a className="link mono tx-link" href={url} rel="noopener noreferrer" target="_blank">
      {shortHash(hash)}
    </a>
  ) : (
    <span className="mono">{shortHash(hash)}</span>
  );
}
