// What a part of a page shows when there is nothing to show yet, in words, with what to do next.
import type { ReactNode } from "react";
import { Icon } from "./icons";
import type { IconName } from "./icons";

/** `level` is the heading's level: 2 where the state sits directly under the page's own heading, 3 inside a section. */
export function EmptyState({ title, icon, testid, state, level = 3, children }: { title: string; icon?: IconName; testid?: string; state?: string; level?: 2 | 3; children?: ReactNode }) {
  const Heading = level === 2 ? "h2" : "h3";
  return (
    <div className="empty" data-testid={testid} data-state={state}>
      {icon ? (
        <span className="empty-icon" aria-hidden="true">
          <Icon name={icon} size={24} />
        </span>
      ) : null}
      <Heading>{title}</Heading>
      {children}
    </div>
  );
}
