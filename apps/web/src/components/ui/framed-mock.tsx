// A frame around a piece of the product itself, with a title bar and a label that says what it is showing:
//
//   Live     real data from QIE mainnet or from the services this site is set to when their funds are real
//   Sandbox  no real funds: a site set to a local node or another test network
//   Example  code from the repository, not a reading of anything
//   Reading  a reading is on its way
//   No data  nothing could be read, and the frame says so rather than showing a stand-in
import type { ReactNode } from "react";

export type FrameLabel = "Live" | "Sandbox" | "Example" | "Reading" | "No data";

export const frameLabel = (realFunds: boolean): FrameLabel => (realFunds ? "Live" : "Sandbox");

export function FramedMock({ title, label, note, children }: { title: string; label: FrameLabel; note?: string; children: ReactNode }) {
  return (
    <figure className="frame">
      <div className="frame-bar">
        <span className="frame-dots" aria-hidden="true">
          <span />
          <span />
          <span />
        </span>
        <span className="frame-title">{title}</span>
        <span className={label === "Live" ? "tag tag-success" : label === "Sandbox" ? "tag tag-warn" : "tag"} data-frame-label={label}>
          {label}
        </span>
      </div>
      <div className="frame-body">{children}</div>
      {note ? <figcaption className="frame-note">{note}</figcaption> : null}
    </figure>
  );
}
