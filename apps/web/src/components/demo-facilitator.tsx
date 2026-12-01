"use client";
// "Connect to a Sluice facilitator": paste a facilitator's address and read its /health and /status. It reads and nothing else: no
// payment is made from this panel. The public site checks QIE mainnet, at an https address, and says so. With
// NEXT_PUBLIC_DEV_NETWORKS=1 the person may choose a local node or the testnet instead, starting on "Local", and an address on
// this machine is taken.
import { useState } from "react";
import type { KeyboardEvent } from "react";
import { getHealth, getStatus, targetWarning, validateFacilitatorUrl } from "../lib/facilitator";
import type { HealthView, StatusView } from "../lib/facilitator";
import { formatQie, shortAddress } from "../lib/format";
import { NETWORKS } from "../lib/networks";
import type { NetworkId } from "../lib/networks";
import { useConfig } from "./providers";
import { ProgressBar } from "./ui/progress-bar";

const DEV_ORDER: NetworkId[] = ["local", "testnet", "mainnet"];
const PUBLIC_ORDER: NetworkId[] = ["mainnet"];

export function FacilitatorPanel() {
  const config = useConfig();
  const order = config.devNetworks ? DEV_ORDER : PUBLIC_ORDER;
  const [target, setTarget] = useState<NetworkId>(order[0]!);
  const [text, setText] = useState(config.facilitatorUrl ?? "");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [health, setHealth] = useState<HealthView | null>(null);
  const [intent, setIntent] = useState("");
  const [status, setStatus] = useState<StatusView | null>(null);
  const [statusProblem, setStatusProblem] = useState<string | null>(null);

  // An address on this machine, and the warnings about the choice of network, belong to development.
  const check = validateFacilitatorUrl(text, { local: config.devNetworks });
  const network = NETWORKS[target];
  const warning = config.devNetworks && check.ok ? targetWarning(target, check.url) : undefined;
  const chainNote = health?.chainId !== undefined && health.chainId !== network.chainId ? `The facilitator reports chain ${health.chainId}, not ${network.chainId}.` : undefined;

  /** A radio group has one tab stop: the arrows move the choice, and the focus with it. */
  const onRadioKey = (e: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const step = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? order.length - 1 : 0;
    if (step === 0) return;
    e.preventDefault();
    const next = order[(index + step) % order.length]!;
    setTarget(next);
    e.currentTarget.parentElement?.querySelector<HTMLButtonElement>(`[data-testid="target-${next}"]`)?.focus();
  };

  const readHealth = async () => {
    if (!check.ok) return setProblem(check.reason);
    setBusy(true);
    setProblem(null);
    setHealth(null);
    const res = await getHealth(check.url);
    setBusy(false);
    if (res.ok) setHealth(res.health);
    else setProblem(res.reason);
  };

  const readStatus = async () => {
    if (!check.ok) return setStatusProblem(check.reason);
    setStatus(null);
    setStatusProblem(null);
    const res = await getStatus(check.url, intent);
    if (res.ok) setStatus(res.status);
    else setStatusProblem(res.reason);
  };

  return (
    <div className="card card-solid stack" data-testid="facilitator-panel">
      <h3 className="h-card">Connect to a Sluice facilitator</h3>
      <p className="muted">Read a facilitator&apos;s health and one intent&apos;s state. It only reads: no payment, no key.</p>

      {order.length > 1 ? (
        <fieldset className="stack networks">
          <legend className="label">Network you are checking</legend>
          <div className="seg" role="radiogroup" aria-label="Network">
            {order.map((id, index) => (
              <button key={id} type="button" role="radio" aria-checked={target === id} tabIndex={target === id ? 0 : -1} onClick={() => setTarget(id)} onKeyDown={(e) => onRadioKey(e, index)} data-testid={`target-${id}`}>
                {NETWORKS[id].label}
                {id !== "local" ? ` (${NETWORKS[id].chainId})` : ""}
              </button>
            ))}
          </div>
          <p className={network.realFunds ? "banner" : "banner banner-info"} data-testid="target-note">
            <span className={network.realFunds ? "tag tag-warn" : "tag tag-info"}>{network.realFunds ? "Real funds" : "No real funds"}</span>
            <span>
              {network.label}, chain {network.chainId}. {network.note}
            </span>
          </p>
        </fieldset>
      ) : (
        <p className="muted" data-testid="target-note">
          Checks a facilitator on {network.label}, chain {network.chainId}.
        </p>
      )}

      <div className={text && !check.ok ? "field field-error" : "field"}>
        <label htmlFor="fac-url">Facilitator address</label>
        <input id="fac-url" value={text} onChange={(e) => setText(e.target.value)} placeholder={config.devNetworks ? "http://127.0.0.1:8402" : "https://facilitator.example"} autoComplete="off" spellCheck={false} />
        {text && !check.ok ? <span className="field-error-text">{check.reason}</span> : <span className="hint">{config.devNetworks ? "An https address, or an http address on this machine." : "An https address."}</span>}
      </div>
      {warning ? <p className="banner banner-info" role="status">{warning}</p> : null}
      <div className="row">
        <button type="button" className="btn btn-dark" onClick={() => void readHealth()} disabled={busy || !check.ok} data-testid="fac-health">
          {busy ? "Reading…" : "Read /health"}
        </button>
      </div>
      {problem ? <p className="banner banner-error" role="alert" data-testid="fac-problem">{problem}</p> : null}
      {chainNote ? <p className="banner banner-error" role="alert">{chainNote}</p> : null}
      {health?.budgetWei && health.spentWei && BigInt(health.budgetWei) > 0n ? (
        <ProgressBar
          label="Relayer's gas budget today"
          // The two figures are in wei; their share is all the bar needs.
          value={Number((BigInt(health.spentWei) * 10_000n) / BigInt(health.budgetWei))}
          max={10_000}
          text={`${formatQie(BigInt(health.spentWei))} of ${formatQie(BigInt(health.budgetWei))} QIE spent`}
          testid="fac-budget"
        />
      ) : null}
      {health ? (
        <dl className="kv" data-testid="fac-result">
          <div><dt>Chain</dt><dd>{health.chainId ?? "not reported"}</dd></div>
          <div><dt>Router</dt><dd>{health.router ?? "not reported"}</dd></div>
          <div><dt>Vault</dt><dd>{health.vault ?? "not reported"}</dd></div>
          <div><dt>Relayer</dt><dd>{health.relayer ? shortAddress(health.relayer) : "not reported"}</dd></div>
          <div><dt>Relayer balance</dt><dd>{health.relayerBalanceWei ? `${formatQie(BigInt(health.relayerBalanceWei))} QIE` : "not reported"}</dd></div>
          <div><dt>Gas budget today</dt><dd>{health.budgetWei && health.spentWei ? `${formatQie(BigInt(health.spentWei))} of ${formatQie(BigInt(health.budgetWei))} QIE spent` : "not reported"}</dd></div>
          <div><dt>Queued intents</dt><dd>{health.queued ?? "not reported"}</dd></div>
          <div><dt>Alerts</dt><dd>{health.alerts.length === 0 ? "none" : health.alerts.join(", ")}</dd></div>
        </dl>
      ) : null}

      <div className="field">
        <label htmlFor="fac-intent">Intent id</label>
        <input id="fac-intent" value={intent} onChange={(e) => setIntent(e.target.value.trim())} placeholder="0x… (64 hex characters)" autoComplete="off" spellCheck={false} />
      </div>
      <div className="row">
        <button type="button" className="btn btn-soft" onClick={() => void readStatus()} disabled={!check.ok || intent === ""} data-testid="fac-status">
          Read /status
        </button>
      </div>
      {statusProblem ? <p className="field-error-text" role="alert" data-testid="fac-status-problem">{statusProblem}</p> : null}
      {status ? (
        <dl className="kv" data-testid="fac-status-result">
          <div><dt>State</dt><dd>{status.status}</dd></div>
          <div><dt>Transaction</dt><dd>{status.transaction ?? "none yet"}</dd></div>
          <div><dt>Block</dt><dd>{status.blockNumber ?? "none yet"}</dd></div>
          {status.reason ? <div><dt>Reason</dt><dd>{status.reason}</dd></div> : null}
        </dl>
      ) : null}
    </div>
  );
}
