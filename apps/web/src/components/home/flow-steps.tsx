// One paid call in five steps, in the order they happen. An ordered list: the numbers are the drawing, and the words are the description.
import { Icon } from "../ui/icons";
import type { IconName } from "../ui/icons";

export const CALL_STEPS: ReadonlyArray<{ id: string; title: string; icon: IconName; body: string }> = [
  { id: "request", title: "Request", icon: "plug", body: "The agent calls a priced tool." },
  { id: "402", title: "402", icon: "document", body: "The tool replies with its price." },
  { id: "sign", title: "Sign", icon: "key", body: "The agent signs, within its limits." },
  { id: "settle", title: "Settle", icon: "layers", body: "The payment settles on QIE." },
  { id: "result", title: "Result", icon: "checkCircle", body: "The tool’s answer comes back." },
];

export function FlowSteps() {
  return (
    <ol className="flow" data-testid="call-flow">
      {CALL_STEPS.map((s) => (
        <li key={s.id} className="flow-step">
          <span className="flow-mark">
            <Icon name={s.icon} size={20} />
          </span>
          <span className="flow-words">
            <strong>{s.title}</strong>
            <span className="muted">{s.body}</span>
          </span>
        </li>
      ))}
    </ol>
  );
}
