import type { ReactNode } from "react";
import { GrainShape } from "./ui/grain-shape";
import { Squares } from "./ui/pill";

export function PageHead({ eyebrow, title, children }: { eyebrow: string; title: string; children?: ReactNode }) {
  return (
    <header className="page-head">
      <GrainShape kind="step" tone="sky" className="head-shape" />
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
