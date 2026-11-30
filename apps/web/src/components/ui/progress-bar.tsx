// How much of a limit is used, from two real figures. The browser's own <progress> element draws it, so it needs no style attribute (the
// Content Security Policy allows none) and a screen reader reads its value.
import { useId } from "react";

export function ProgressBar({ label, value, max, text, testid }: { label: string; value: number; max: number; text: string; testid?: string }) {
  const id = useId();
  const top = max > 0 ? max : 1;
  return (
    <div className="meter" data-testid={testid}>
      <div className="meter-head">
        <span id={id}>{label}</span>
        <span className="mono">{text}</span>
      </div>
      <progress max={top} value={Math.min(Math.max(0, value), top)} aria-labelledby={id}>
        {text}
      </progress>
    </div>
  );
}
