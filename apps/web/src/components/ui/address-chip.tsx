"use client";
// An address, shortened, with a button that copies the whole of it and, where the network has an explorer, a link to its page there.
import { shortAddress } from "../../lib/format";
import { Icon } from "./icons";
import { useToast } from "./toast";

export function AddressChip({ address, url, label = "address", testid }: { address: string; url?: string; label?: string; testid?: string }) {
  const notify = useToast();
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(address);
      notify(`Copied the ${label}`);
    } catch {
      notify(`The ${label} could not be copied. Select it and copy it by hand.`);
    }
  };
  return (
    <span className="address-chip">
      <span className="address" title={address} data-testid={testid}>
        {shortAddress(address)}
      </span>
      <button type="button" className="chip-action" onClick={() => void copy()} aria-label={`Copy the ${label} ${address}`}>
        <Icon name="copy" size={16} />
      </button>
      {url ? (
        <a className="chip-action" href={url} rel="noopener noreferrer" target="_blank" aria-label={`Open the ${label} on the explorer`}>
          <Icon name="external" size={16} />
        </a>
      ) : null}
    </span>
  );
}
