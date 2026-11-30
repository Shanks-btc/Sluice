"use client";
// The demo page's two modes. Real payment is the default and comes first. The sandbox is a secondary tab, labelled as what it is: a
// simulation with no wallet and no funds, whose output is never a record of anything real.
import type { ReactNode } from "react";
import { Tabs } from "./ui/tabs";

export const DEMO_TABS = [
  { id: "live", label: "Real payment" },
  { id: "sandbox", label: "Sandbox (no funds)" },
] as const;
export type DemoTabId = (typeof DEMO_TABS)[number]["id"];

export function DemoTabs({ live, sandbox, initial = "live" }: { live: ReactNode; sandbox: ReactNode; initial?: DemoTabId }) {
  return (
    <Tabs
      label="Demo mode"
      testid="demo-tabs"
      initial={initial}
      items={[
        { ...DEMO_TABS[0], icon: "bolt", panel: live },
        {
          ...DEMO_TABS[1],
          icon: "layers",
          panel: (
            <div className="stack gap-lg">
              <p className="banner banner-info" data-testid="sandbox-banner">
                Sandbox: simulated, no wallet, no chain, no funds. What it shows is built from the messages in the spec&apos;s test vectors. It is not a record of anything that happened, and nothing here is counted as evidence.
              </p>
              {sandbox}
            </div>
          ),
        },
      ]}
    />
  );
}
