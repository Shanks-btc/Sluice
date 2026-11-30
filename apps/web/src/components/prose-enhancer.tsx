"use client";
// Adds two conveniences to a rendered document after it is on the page: a button on each code block that copies it, and a link beside each
// section heading that points at that section. The document reads the same without them. Everything is built with the DOM and text, never
// from HTML in a string, and no style attribute is set.
import { useEffect, useRef } from "react";
import type { ReactNode } from "react";
import { useToast } from "./ui/toast";

export function ProseEnhancer({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const notify = useToast();

  useEffect(() => {
    const container = root.current;
    if (!container) return;
    const added: Element[] = [];
    for (const pre of container.querySelectorAll<HTMLPreElement>(".prose pre")) {
      const wrap = document.createElement("div");
      wrap.className = "prose-code";
      pre.before(wrap);
      const button = document.createElement("button");
      button.type = "button";
      button.className = "copy-code";
      button.textContent = "Copy";
      button.setAttribute("aria-label", "Copy this code");
      const text = pre.textContent ?? "";
      button.addEventListener("click", () => {
        navigator.clipboard.writeText(text).then(
          () => notify("Copied the code"),
          () => notify("The code could not be copied. Select it and copy it by hand."),
        );
      });
      wrap.append(button, pre);
      // A box that scrolls sideways has to be reachable from the keyboard.
      pre.tabIndex = 0;
      added.push(wrap);
    }
    // A table whose first column has no heading leaves an empty header cell, which a screen reader announces as a heading with no name. It is
    // an ordinary empty cell.
    const blanks: Array<[Element, Element]> = [];
    for (const th of container.querySelectorAll(".prose th")) {
      if ((th.textContent ?? "").trim() !== "") continue;
      const cell = document.createElement("td");
      th.replaceWith(cell);
      blanks.push([cell, th]);
    }
    // A table wider than its box scrolls inside it, and a box that scrolls has to be reachable from the keyboard. Whether it does depends on
    // the width of the screen, so it is looked at again when the width changes.
    const tables = [...container.querySelectorAll<HTMLDivElement>(".prose .table-scroll")];
    const reachable = () => {
      for (const box of tables) {
        if (box.scrollWidth > box.clientWidth) {
          box.tabIndex = 0;
          box.setAttribute("role", "region");
          box.setAttribute("aria-label", `A table, ${tables.indexOf(box) + 1} of ${tables.length}, scrolls sideways`);
        } else {
          box.removeAttribute("tabindex");
          box.removeAttribute("role");
          box.removeAttribute("aria-label");
        }
      }
    };
    const watcher = new ResizeObserver(reachable);
    watcher.observe(container);
    reachable();
    for (const heading of container.querySelectorAll<HTMLHeadingElement>(".prose h2[id], .prose h3[id]")) {
      const link = document.createElement("a");
      link.className = "heading-anchor";
      link.href = `#${heading.id}`;
      link.textContent = "#";
      link.setAttribute("aria-label", `Link to the section: ${heading.textContent ?? heading.id}`);
      heading.append(link);
      added.push(link);
    }
    return () => {
      watcher.disconnect();
      for (const [cell, th] of blanks) cell.replaceWith(th);
      for (const node of added) {
        if (node.classList.contains("prose-code")) {
          const pre = node.querySelector("pre");
          if (pre) node.replaceWith(pre);
        } else node.remove();
      }
    };
  }, [notify]);

  return <div ref={root}>{children}</div>;
}
