"use client";
// The builder's tools as the tool server declares them (names and prices as the builder configured them), who is paid for them, and a
// test button: one real paid call from the connected wallet, reviewed and signed like any other. Reading needs no wallet.
import { useEffect, useState } from "react";
import { toolIdOf } from "@sluice/sdk/protocol";
import type { FlowDeps } from "../lib/flows";
import { readToolServer } from "../lib/paid-call";
import type { ToolServerRead } from "../lib/paid-call";
import type { ChainReader, SettlementRow } from "../lib/reads";
import { shortAddress } from "../lib/format";
import { categoryOf } from "../lib/tool-catalogue";
import { PaidCallPanel } from "./paid-call-panel";
import { useConfig } from "./providers";
import { EmptyState } from "./ui/empty-state";
import { Skeleton } from "./ui/skeleton";
import { ToolCard } from "./ui/tool-card";

/** `settlements` is the latest ones read for the address in view, when there is one: they give each tool's settled calls. */
export function BuilderTools({ reader, account, deps, viewing, settlements }: { reader: ChainReader; account: string | null; deps: FlowDeps | null; viewing: string | null; settlements?: readonly SettlementRow[] | null }) {
  const config = useConfig();
  const [server, setServer] = useState<ToolServerRead | "loading" | "unconfigured">(config.toolsUrl ? "loading" : "unconfigured");

  useEffect(() => {
    if (!config.toolsUrl) return;
    let live = true;
    setServer("loading");
    void readToolServer(config.toolsUrl, { chainId: config.chainId, router: reader.routerAddress }).then((r) => {
      if (live) setServer(r);
    });
    return () => {
      live = false;
    };
  }, [config.toolsUrl, config.chainId, reader.routerAddress]);

  // A tool's count is shown only when the settlements read are the ones paid to the tools' payee.
  const countFor = (name: string, payee: string): { count: number; note: string } | undefined =>
    settlements && viewing && viewing.toLowerCase() === payee.toLowerCase()
      ? { count: settlements.filter((s) => s.toolId.toLowerCase() === toolIdOf(name).toLowerCase()).length, note: "Among the latest settlements" }
      : undefined;

  return (
    <div className="stack gap-xl" data-testid="builder-tools">
      <section className="stack" aria-labelledby="tools-title">
        <h2 id="tools-title" className="h-section">Registered tools and prices</h2>
        {server === "unconfigured" ? (
          <EmptyState title="No tool server set" icon="server" testid="tools-none">
            <p>This site has no tool server address (<code>NEXT_PUBLIC_TOOLS_URL</code>), so there are no registered tools to list. The prices are the builder&apos;s own, set where the tool server runs.</p>
          </EmptyState>
        ) : server === "loading" ? (
          <Skeleton text="Reading the tool server…" />
        ) : !server.ok ? (
          <p className="banner banner-error" role="alert" data-testid="tools-list-error">{server.reason}</p>
        ) : (
          <>
            <div className="tool-grid" data-testid="tools-table">
              {server.info.tools.map((t) => (
                <ToolCard key={t.name} name={t.name} price={t.price} builder={server.info.payee} category={categoryOf(t.name)} settled={countFor(t.name, server.info.payee)} status={{ label: "Priced", tone: "info" }} />
              ))}
            </div>
            <p className="muted" data-testid="tools-payee">
              Paid to <span className="address">{shortAddress(server.info.payee)}</span>. {viewing && viewing.toLowerCase() !== server.info.payee.toLowerCase() ? "That is not the address you are looking at, so these tools do not earn for it." : "The prices are the builder's, as the tool server states them."}
            </p>
          </>
        )}
      </section>
      <PaidCallPanel
        reader={reader}
        account={account}
        deps={deps}
        title="Test your tool"
        intro="Makes one real paid call from your connected wallet, so you see what a customer sees: the price, the review, the answer and the settlement. It is paid from your prepaid balance, to the address the tool server declares."
      />
    </div>
  );
}
