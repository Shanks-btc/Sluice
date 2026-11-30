// One paid call in five steps, in the order they happen. An ordered list: the numbers and the line between them are the drawing, and the
// words are the description.
import { Icon } from "../ui/icons";
import type { IconName } from "../ui/icons";

export const CALL_STEPS: ReadonlyArray<{ id: string; title: string; icon: IconName; body: string }> = [
  { id: "request", title: "Request", icon: "plug", body: "The agent calls a priced MCP tool. The call carries no payment yet." },
  { id: "402", title: "402", icon: "document", body: "The tool answers that payment is required: the price in QUSDC, the payee and the router, in the x402-over-MCP message format." },
  { id: "sign", title: "Sign intent", icon: "key", body: "The agent checks the price against its owner's limits, signs one EIP-712 payment and calls again." },
  { id: "settle", title: "Settle", icon: "layers", body: "The facilitator checks the payment and settles it on the router, in a batch with others." },
  { id: "result", title: "Result", icon: "checkCircle", body: "The tool's answer comes back. The hosted tool server returns it once the payment has settled." },
];

export function FlowSteps() {
  return (
    <ol className="flow" data-testid="call-flow">
      {CALL_STEPS.map((s, i) => (
        <li key={s.id} className="flow-step">
          <span className="flow-mark">
            <Icon name={s.icon} size={22} />
          </span>
          <span className="flow-number mono" aria-hidden="true">
            {String(i + 1).padStart(2, "0")}
          </span>
          <h3>{s.title}</h3>
          <p className="muted">{s.body}</p>
        </li>
      ))}
    </ol>
  );
}
