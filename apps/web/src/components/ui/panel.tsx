// The large rounded section card: words on one side, a framed piece of the product on the other, over a tinted backdrop. `flip` puts the
// picture on the left on a wide screen; on a narrow one the words always come before it.
import type { ReactNode } from "react";
import { ButtonLink } from "./button";
import { Icon } from "./icons";
import type { IconName } from "./icons";

export type Feature = { icon: IconName; label: string };

export function FeatureChips({ items }: { items: readonly Feature[] }) {
  return (
    <ul className="feature-chips">
      {items.map((f) => (
        <li key={f.label}>
          <Icon name={f.icon} />
          {f.label}
        </li>
      ))}
    </ul>
  );
}

export function Panel({ id, title, text, features, link, flip = false, children }: { id: string; title: string; text: string; features: readonly Feature[]; link?: { href: string; label: string }; flip?: boolean; children: ReactNode }) {
  const heading = `${id}-title`;
  return (
    <article id={id} className={flip ? "panel panel-split panel-flip" : "panel panel-split"} aria-labelledby={heading}>
      <div className="panel-words">
        <h3 id={heading} className="panel-title">
          {title}
        </h3>
        <p className="panel-text">{text}</p>
        <FeatureChips items={features} />
        {link ? (
          <div className="panel-link">
            <ButtonLink href={link.href}>{link.label}</ButtonLink>
          </div>
        ) : null}
      </div>
      <div className="panel-visual">{children}</div>
    </article>
  );
}
