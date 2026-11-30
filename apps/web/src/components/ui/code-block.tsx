"use client";
// A code sample with its name, a copy button and light colouring. The box scrolls sideways, so it can be reached from the keyboard.
import { highlight } from "../../lib/highlight";
import { Icon } from "./icons";
import { useToast } from "./toast";

export function CodeBlock({ code, title, testid }: { code: string; title: string; testid?: string }) {
  const notify = useToast();
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      notify("Copied the code");
    } catch {
      notify("The code could not be copied. Select it and copy it by hand.");
    }
  };
  return (
    <div className="code-block">
      <div className="code-bar">
        <span className="mono">{title}</span>
        <button type="button" className="btn btn-soft btn-sm" onClick={() => void copy()} aria-label={`Copy the code in ${title}`}>
          <Icon name="copy" size={16} />
          Copy
        </button>
      </div>
      {/* eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex */}
      <pre className="code" tabIndex={0} aria-label={title} data-testid={testid}>
        <code>
          {highlight(code).map((t, i) =>
            t.kind === "plain" ? (
              t.text
            ) : (
              <span key={i} className={`tok-${t.kind}`}>
                {t.text}
              </span>
            ),
          )}
        </code>
      </pre>
    </div>
  );
}
