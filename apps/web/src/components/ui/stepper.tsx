// Where a person is in a sequence: each step with its number or a tick, the one to do now marked. The state is in words for a screen
// reader as well as in the shape and colour.
import { Icon } from "./icons";

export type Step = { id: string; label: string; done: boolean };

export function Stepper({ label, steps, testid }: { label: string; steps: readonly Step[]; testid?: string }) {
  const current = steps.find((s) => !s.done)?.id;
  return (
    <ol className="stepper" aria-label={label} data-testid={testid}>
      {steps.map((s, i) => {
        const state = s.done ? "done" : s.id === current ? "current" : "next";
        return (
          <li key={s.id} className={`stepper-step stepper-${state}`} aria-current={state === "current" ? "step" : undefined} data-step={s.id} data-state={state}>
            <span className="stepper-dot" aria-hidden="true">
              {s.done ? <Icon name="check" size={16} /> : i + 1}
            </span>
            <span className="stepper-label">{s.label}</span>
            <span className="sr-only">{state === "done" ? ", done" : state === "current" ? ", to do now" : ", to come"}</span>
          </li>
        );
      })}
    </ol>
  );
}
