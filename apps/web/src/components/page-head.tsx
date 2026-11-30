import type { ReactNode } from "react";
import { Squares } from "./ui/pill";

export function PageHead({ eyebrow, title, children }: { eyebrow: string; title: string; children?: ReactNode }) {
  return (
    <header className="page-head">
      <div className="shapes shapes-quiet" aria-hidden="true">
        <span className="shape shape-a" />
        <span className="shape shape-b" />
      </div>
      <div className="wrap page-head-inner">
        <p className="pill">
          <Squares />
          <span>{eyebrow}</span>
        </p>
        <h1>{title}</h1>
        {children ? <div className="page-lede">{children}</div> : null}
      </div>
    </header>
  );
}
