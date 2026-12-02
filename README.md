# Sluice

![Sluice: pay-per-use for AI tools and APIs on QIE](docs/images/banner.png)

Payment middleware that lets MCP builders get paid, with an MCP-compatible wallet so AI agents can pay for the tools and services they use. Agents pay per request on QIE using HTTP 402-style payments, in QUSDC, with no manual subscriptions or API keys.

[Live app](https://sluice-psi.vercel.app) · [Facilitator health](https://sluice-facilitator.vercel.app/health) · [Tool server health](https://sluice-tools.vercel.app/health) · [Repository](https://github.com/Shanks-btc/Sluice) · [Demo video](https://www.youtube.com/watch?v=zvELVn8rNxU)

**Watch the demo:** [Sluice demo on YouTube](https://www.youtube.com/watch?v=zvELVn8rNxU)

![The Sluice home page](docs/images/hero.png)

[![Watch the Sluice demo on YouTube](docs/images/video-thumbnail.png)](https://www.youtube.com/watch?v=zvELVn8rNxU)

## For judges

| What you want | Where |
| --- | --- |
| Live app | [sluice-psi.vercel.app](https://sluice-psi.vercel.app) |
| Demo video | [Sluice demo on YouTube](https://www.youtube.com/watch?v=zvELVn8rNxU) |
| Proof | [/evidence on the live app](https://sluice-psi.vercel.app/evidence) and [docs/EVIDENCE.md](docs/EVIDENCE.md) |
| Re-check it yourself | `pnpm evidence:check` re-reads every evidence row from QIE's public RPC and needs no keys. It asks the explorer only for the router's source row. |
| Limits and risks | [Known limits](#known-limits), [SECURITY.md](SECURITY.md) and [/security](https://sluice-psi.vercel.app/security) |
| Prior work | [docs/PRIOR-WORK.md](docs/PRIOR-WORK.md) |

## What is proven

Read from [docs/EVIDENCE.md](docs/EVIDENCE.md). `pnpm evidence:check` read every row back from QIE mainnet on 2026-12-02: 17 rows, 17 passed.

- **17 verified mainnet rows, on 12 transactions.** Each links to the explorer and carries the command that checks it again.
- **The router's deposit, settle, batch settle, withdraw and refund each have a mainnet row.** So does a start with no QIE, where the facilitator sends the gas.
- **All three example tools have a settled payment:** `dex_quote` (0.002 QUSDC), `contract_lookup` (0.005) and `token_risk_check` (0.010).
- **A `dex_quote` call of 2026-11-30, made through the hosted facilitator and tool server, settled on mainnet:** [the transaction](https://mainnet.qie.digital/tx/0x084cb6fc8ae736edaca183bdbaa1917335e4de63b0d67ab5950229efb83b6873). The row shows the settlement, and [docs/HOSTED-PAID-CALL.md](docs/HOSTED-PAID-CALL.md) shows how the call was made.
- **A real wallet paid in the web app on 2026-12-02:** the founder's own spare wallet, one `token_risk_check` payment of 0.01 QUSDC. Its [deposit](https://mainnet.qie.digital/tx/0xc6e610919ef802092b2bdc3580a63700a319484fe7f82a3b6bd38f6d8202d910) and [settlement](https://mainnet.qie.digital/tx/0x094f94b1656da98c5224dceffb6a7de9a69083d5c366c16d5ac565cdd52ad50c) are on mainnet.
- **The router's source is verified on the explorer.** The row of 2026-11-23 links to [its page](https://mainnet.qie.digital/address/0xf6F4C1Cc954B1798d134750438ada58768978716?tab=contract).

All of these rows are about the project's own wallets: see [Known limits](#known-limits).

## Contents

- [For judges](#for-judges)
- [What is proven](#what-is-proven)
- [Try it in 2 minutes](#try-it-in-2-minutes)
- [The problem](#the-problem)
- [What Sluice does](#what-sluice-does)
- [How it works](#how-it-works)
- [Architecture](#architecture)
- [Core components](#core-components)
- [What the server does, and what it never does](#what-the-server-does-and-what-it-never-does)
- [What QIE provides](#what-qie-provides)
- [Current status](#current-status)
- [Safety and tests](#safety-and-tests)
- [Quick start](#quick-start)
- [Environment variables](#environment-variables)
- [Repository layout](#repository-layout)
- [Known limits](#known-limits)
- [Roadmap](#roadmap)
- [Built at QIE Hackathon 3.0](#built-at-qie-hackathon-30)

## Try it in 2 minutes

| # | Do | See |
| --- | --- | --- |
| 1 | Open the [demo](https://sluice-psi.vercel.app/demo). | Two tabs, "Real payment" and "Sandbox (no funds)". Four steps: Connect, Deposit, Call, Result. |
| 2 | No funds? Open "Sandbox (no funds)" and press "Run the walkthrough". | Seven steps of one payment, marked "Simulated — no real funds, no chain". |
| 3 | With QUSDC: connect your wallet on QIE mainnet. | Your QUSDC, QIE and prepaid balances. |
| 4 | Keep 0.10 QUSDC, press "Review deposit" and confirm. | The wallet asks to approve exactly that amount, then to deposit it. |
| 5 | Choose a tool and press "Review payment". | The price, who is paid, and what you will sign. |
| 6 | Confirm and sign one message. | The tool's answer, then the settlement with an explorer link. |

Steps 4 to 6 use real QUSDC. One real wallet has been tried with these pages, the founder's own spare wallet, for one 0.01 QUSDC `token_risk_check` payment on 2026-12-02: see [Current status](#current-status).

On your own computer, in one line:

```bash
pnpm install; pnpm build; pnpm web:dev
```

Then open `http://localhost:3000/demo`. The sandbox tab needs no settings.

## The problem

- Subscriptions and API keys need a person to sign up. An agent that finds a tool while it works cannot.
- MCP has no payment step. So charging per request on QIE takes extra work from every builder.
- Agents need limits. A wallet key with none can spend all that it controls.

**MCP builders** get a paywall that they add to a tool: a price in QUSDC, a payee, and earnings that they can withdraw at any time.

**Agent owners** keep control: each agent key has a budget, a cap per call, an expiry and a tool list, and the owner can revoke it at once.

## What Sluice does

| Principle | What it means |
| --- | --- |
| Pay per request | An agent calls a priced tool, signs once, and gets the result. |
| Get paid as a builder | Put a price on your MCP tool and withdraw your earnings anytime. |
| Verify every payment | Each recorded transaction links to the explorer, so anyone can check it. |
| Stay in control | An agent key spends only inside the budget, the cap per call, the expiry and the tool list its owner set, and the vault enforces them on chain. |

![The demo page, with the Connect, Deposit, Call and Result steps](docs/images/demo.png)

![The builder page, with the code that puts a price on a tool](docs/images/builder.png)

## How it works

An agent reaches a paid tool through its proxy. The tool names its price, the proxy signs inside your budget, and the payment settles on QIE in batches.

The parts, and where each key lives (blue parts hold a key, white parts hold none):

```mermaid
%%{init: {"theme": "base", "themeVariables": {"primaryColor": "#DBEBF7", "primaryTextColor": "#21201E", "primaryBorderColor": "#0B75AC", "secondaryColor": "#E3EDF4", "tertiaryColor": "#F3F4F5", "lineColor": "#3492C3", "clusterBkg": "#F3F4F5", "clusterBorder": "#B7CDDA", "edgeLabelBackground": "#FFFFFF"}}}%%
flowchart TB
  OW["Your wallet<br/>KEY: owner"]:::key
  subgraph agent["Agent's machine"]
    AI["AI agent"]:::nokey
    PX["Payment proxy<br/>KEY: agent session key"]:::key
    WM["Wallet MCP<br/>keeps no key, cannot sign"]:::nokey
  end
  WEB["Web app<br/>no key"]:::nokey
  TS["Builder's tool server with the Sluice SDK<br/>no key, a payee address"]:::nokey
  subgraph host["Facilitator host"]
    FAC["Facilitator<br/>verify, hold, capture, settle"]:::nokey
    REL["Relayer<br/>KEY: gas key, holds QIE"]:::key
  end
  DB[("Upstash Redis, hosted setup<br/>queue, counters, kill switch, payment records")]:::nokey
  subgraph qie["QIE mainnet, chain 1990"]
    R["PaymentRouter"]
    V["AgentVault: agent limits"]
    Q["QUSDC"]
  end
  BW["Builder's wallet<br/>KEY: payee"]:::key
  EV["Evidence file<br/>rows written after a chain read, no key"]:::nokey

  AI -->|"MCP call"| PX
  AI -->|"balance, budget, history"| WM
  WM -.->|"reads"| R
  PX -->|"call, then call with a signed payment"| TS
  OW -.->|"signs in the browser"| WEB
  WEB -->|"call with your signed payment"| TS
  WEB -.->|"status, start with no QIE"| FAC
  TS -->|"verify and settle, or hold and capture"| FAC
  FAC --- REL
  FAC -.->|"stores"| DB
  TS -.->|"stores"| DB
  REL -->|"batchSettle and signed requests"| R
  OW -->|"deposit, refund"| R
  OW -->|"authorise, revoke"| V
  R -->|"asks before an agent spends"| V
  R -->|"holds"| Q
  BW -->|"withdraw"| R
  EV -.->|"reads transactions back"| R
  classDef key fill:#92D5F8,stroke:#063E5B,color:#21201E,stroke-width:2px
  classDef nokey fill:#FFFFFF,stroke:#0B75AC,color:#21201E
```

One paid call, in order:

```mermaid
%%{init: {"theme": "base", "themeVariables": {"primaryColor": "#DBEBF7", "primaryTextColor": "#21201E", "primaryBorderColor": "#0B75AC", "lineColor": "#0B75AC", "actorBkg": "#DBEBF7", "actorBorder": "#0B75AC", "actorTextColor": "#21201E", "actorLineColor": "#3492C3", "signalColor": "#21201E", "signalTextColor": "#21201E", "labelBoxBkgColor": "#E3EDF4", "labelBoxBorderColor": "#0B75AC", "labelTextColor": "#21201E", "loopTextColor": "#21201E", "noteBkgColor": "#F3F4F5", "noteBorderColor": "#B7CDDA", "noteTextColor": "#21201E"}}}%%
sequenceDiagram
  participant A as AI agent
  participant P as Payment proxy
  participant S as Tool server
  participant F as Facilitator
  participant R as PaymentRouter
  participant E as Evidence recorder
  rect rgb(255, 255, 255)
    Note over P,R: The owner has deposited and authorised the agent key
    A->>P: call a priced tool
    P->>S: tools/call
    S-->>P: payment required, with price, payee and router
    P->>P: check tool, payee, per-call cap, total cap, expiry
    P->>P: sign a sluice-intent (EIP-712) with the session key
    P->>S: the same call, with the signed payment
    S->>S: check signature, amount, payee, tool, deadline
    alt SDK default order
      S->>F: verify
      F->>R: read balance, nonce and session
      S->>S: run the tool
      S->>F: settle, queued within daily caps
      S-->>P: result, settlement queued
      F->>R: batchSettle, later
    else Hosted tool server
      S->>F: hold, same checks and daily caps
      S->>S: run the tool
      S->>F: capture
      F->>R: batchSettle
      S-->>P: result once settled, else "pending"
    end
    R->>R: AgentVault consume for an agent key, then Settled event
    P-->>A: result
    Note over R,E: Later, run by hand. Not part of a call.
    E->>R: read the transaction back
    Note over R,E: write a row only if the chain shows the claim
  end
```

### One paid call

1. **Fund.** Once, the owner approves an exact amount of QUSDC and deposits it into the router. A wallet with no QIE signs both and the facilitator sends them.
2. **Authorise.** The owner gives the agent's session key a budget, a cap per call, an expiry and a list of tools.
3. **Price.** A builder registers a tool with `paidTool`, with a price in QUSDC and a payee.
4. **Ask.** The agent calls the tool. The server answers with the price, the payee and the router.
5. **Sign.** The proxy checks the price against the owner's budget and signs a `sluice-intent` payment. In the web demo, your own wallet signs.
6. **Retry.** The proxy sends the same call again, with the signed payment.
7. **Check.** The server checks the signature and terms. The facilitator checks the balance, the nonce and the agent's limits.
8. **Run.** By default the tool runs, the payment is queued and the answer returns. The hosted server answers once the payment has settled.
9. **Settle.** The facilitator sends queued payments in one `batchSettle`. A payment that cannot settle is skipped and reported.
10. **Leave.** Earnings go up by the price minus the fee. Builders withdraw and payers refund the rest at any time.

A call writes nothing to the evidence file. Rows are added later, by hand, and only after the recorder reads the transaction back.

### The agent wallet, in two parts

The MCP-compatible wallet of the idea runs beside the agent as two programs:

- **Wallet MCP.** It gives the agent read-only tools: `balance`, `deposit_instructions`, `price_check`, `pay_history` and `budget_status`. It cannot sign.
- **Payment proxy.** It signs a `sluice-intent` payment, and only inside the budget, the cap per call, the expiry and the tool list that the owner set.

Together they are the MCP-compatible wallet in the idea statement: the agent can see its balance and limits, and can pay inside them. Both refuse to start with the owner's own address as the key.

## Architecture

| Layer | Responsibility | Location |
| --- | --- | --- |
| Contracts | Prepaid balances, signed settlement, agent limits | `contracts/PaymentRouter.sol`, `contracts/AgentVault.sol` |
| SDK | The paywall, the payment messages, the facilitator client | `packages/sdk/src/paid-tool.ts`, `packages/sdk/src/protocol.ts` |
| Facilitator | Verify, hold, capture, queue and settle in batches | `packages/facilitator/src/service.ts`, `packages/facilitator/src/server.ts` |
| Relayer | One gas key behind hard limits in code | `packages/facilitator/src/relayer.ts`, `packages/facilitator/src/caps.ts` |
| Proxy | Pays for an agent inside the owner's budget | `packages/proxy/src/proxy.ts`, `packages/proxy/src/policy.ts` |
| Wallet MCP | Read-only wallet tools for an agent | `packages/wallet-mcp/src/server.ts` |
| Web app | Demo, builder and wallet pages, documents, evidence | `apps/web/src/app/page.tsx` |
| Example tools | Three paid tools that read chain data and send nothing | `examples/paid-tools/src/server.ts` |

Payment messages follow the x402 MCP message format, and the scheme, `sluice-intent`, is Sluice's own and is not an official x402 scheme ([spec](docs/SPEC.md)).

## Core components

| Component | What it does | Where |
| --- | --- | --- |
| PaymentRouter | Holds prepaid balances. Settles payments one at a time or in batches. Refunds and withdrawals. | [contract](contracts/PaymentRouter.sol) |
| AgentVault | Agent keys: budget, cap per call, expiry, up to 32 tools, revoke. | [contract](contracts/AgentVault.sol) |
| `paidTool` | Prices a tool. A failed tool is not charged. One payment never runs a tool twice. | [SDK](packages/sdk/README.md) |
| Facilitator API | `/verify`, `/settle`, `/hold`, `/capture`, `/status`, `/onboard`, `/relay`, `/health` | [facilitator](packages/facilitator/README.md) |
| Start with no QIE | The wallet signs, the facilitator tops up the gas and sends. | [spec](docs/SPEC.md) |
| Payment proxy | Refuses an unlisted tool, an unnamed payee, a price over a cap, an expired budget. | [proxy](packages/proxy/README.md) |
| Wallet MCP | `balance`, `deposit_instructions`, `price_check`, `pay_history`, `budget_status`. It cannot sign. | [wallet MCP](packages/wallet-mcp/README.md) |
| Example tools | `token_risk_check` 0.01, `dex_quote` 0.002, `contract_lookup` 0.005 QUSDC. | [tools](examples/paid-tools/README.md) |
| Evidence tools | Record a row only after a chain read, and re-check every row. | [evidence](docs/EVIDENCE.md) |
| Paid-call summary | Counts paid calls and leaves out the project's own wallets. | [summary](src/summary.ts) |
| Web app | Every page, and how to run it. | [web app](docs/WEB-APP.md) |

## What the server does, and what it never does

"The server" means the hosted facilitator, tool server and web app.

| It does | It never does |
| --- | --- |
| Checks each signature and its terms | Holds your owner key or your agent key |
| Reads balances, nonces and agent limits from the chain | Changes a payment's amount, payee or tool |
| Queues signed payments and settles them in batches | Moves your balance without a signed message |
| Pays gas, and tops up a start with no QIE inside caps | Spends past an agent key's limits |
| Stores queued payments, counters and payment records | Takes QUSDC for relaying |
| Can refuse, delay or stop: daily caps and a kill switch | Blocks a refund or withdrawal you send yourself |

What you hold, and what the services see:

```mermaid
%%{init: {"theme": "base", "themeVariables": {"primaryColor": "#DBEBF7", "primaryTextColor": "#21201E", "primaryBorderColor": "#0B75AC", "lineColor": "#3492C3", "clusterBkg": "#F3F4F5", "clusterBorder": "#B7CDDA", "edgeLabelBackground": "#FFFFFF"}}}%%
flowchart TB
  subgraph you["You hold"]
    direction TB
    K["KEYS: wallet key<br/>and agent session key"]:::key
    C["Caps: budget, per call,<br/>expiry, allowed tools"]:::nokey
    S["Switches: revoke,<br/>refund, withdraw"]:::nokey
  end
  subgraph services["Server stores"]
    direction TB
    P["Signed payments<br/>until they settle"]:::nokey
    N["Daily counters and<br/>payment records"]:::nokey
    G["KEY: the relayer's<br/>gas key"]:::key
    X["The operator's<br/>kill switch"]:::nokey
  end
  subgraph never["Server never"]
    direction TB
    N1["holds your keys"]:::nokey
    N2["changes what you signed"]:::nokey
    N3["moves your balance without<br/>a signature from you or your agent"]:::nokey
  end
  CH["QIE checks signature,<br/>nonce, deadline, balance,<br/>agent limits and fee cap"]
  you -->|"signed messages"| services
  services -->|"relays"| CH
  you -->|"direct"| CH
  services -.- never
  classDef key fill:#92D5F8,stroke:#063E5B,color:#21201E,stroke-width:2px
  classDef nokey fill:#FFFFFF,stroke:#0B75AC,color:#21201E
```

How the prepaid balance is funded, and how money leaves:

```mermaid
%%{init: {"theme": "base", "themeVariables": {"primaryColor": "#DBEBF7", "primaryTextColor": "#21201E", "primaryBorderColor": "#0B75AC", "lineColor": "#3492C3", "edgeLabelBackground": "#FFFFFF"}}}%%
flowchart LR
  W["Your wallet<br/>QUSDC"]
  B[("Your prepaid balance<br/>in the router")]
  E[("Builder earnings<br/>in the router")]
  F[("Fee, never above 2%<br/>in the router")]
  BW["Builder's wallet"]
  FW["Fee recipient"]
  W -->|"approve the exact amount, then deposit"| B
  W -.->|"no QIE: sign both, the facilitator sends them"| B
  B -->|"each settled payment, minus the fee"| E
  B -->|"the fee"| F
  B -->|"refund, any time"| W
  B -.->|"signed refund through a relayer"| W
  E -->|"withdraw, any time"| BW
  E -.->|"signed withdrawal through a relayer"| BW
  F -->|"withdraw"| FW
```

Settlement moves balances inside the router. QUSDC leaves it on a refund or a withdrawal.

### Contracts and keys

| | Power | How it is limited |
| --- | --- | --- |
| Can | Change the fee | Never above 200 basis points (2%), and only for later settlements. |
| Can | Change who is credited the fee | Fees already credited stay with their holder. |
| Cannot | Move, freeze or take a payer's balance or a builder's earnings | No function does it. |
| Cannot | Pause, upgrade or replace the contracts | No proxy, no pause, no `delegatecall`, no `selfdestruct`. A test reads the bytecode. |
| Cannot | Change the token, the vault or the owner | They are fixed at deployment. |
| Cannot | Spend an agent's session | Only the router can. |

- **Agent keys** have a budget, a cap per call, an expiry and allowed tools. Revoking takes effect at once.
- **No daily cap per agent key.** Daily caps belong to the facilitator.
- **No open allowance.** The web app and the SDK approve exactly the deposit.
- **Leave any time.** Refunds and withdrawals have no delay and need no approval.
- One power sits outside Sluice: see the QUSDC row under [Known limits](#known-limits). More in [SECURITY.md](SECURITY.md).

![The wallet page, where agent keys and their limits are managed](docs/images/wallet.png)

## What QIE provides

Read from the router on QIE mainnet on 2026-12-01.

| Piece | Value | How Sluice uses it |
| --- | --- | --- |
| QIE mainnet | Chain 1990 | Where the contracts run. |
| QUSDC | `0x3F43DA82eC9A4f5285F10FaF1F26EcA7319E5DA5`, 6 decimals | Deposited, settled and withdrawn. It has no `permit`. |
| PaymentRouter | `0xf6F4C1Cc954B1798d134750438ada58768978716` | Deployed at block 12119118. Fee 1% today. |
| AgentVault | `0xC8bfECBF9Dc5d18943b38873705DeeE9D13d751B` | Created by the router. |
| Explorer | <https://mainnet.qie.digital> | Each recorded transaction links to it. |
| RPC | `https://rpc1mainnet.qie.digital/` to `rpc5mainnet` | Reads and sends, with fallbacks. |
| Relayers | The facilitator | Sends signed payments and requests and pays the gas. |
| QIE ID | Not used | No documented on-chain read of `.qie` names was found. |
| QIE Wallet | Not integrated | The web app asks any injected wallet. |

Explorer pages: [PaymentRouter](https://mainnet.qie.digital/address/0xf6F4C1Cc954B1798d134750438ada58768978716) · [AgentVault](https://mainnet.qie.digital/address/0xC8bfECBF9Dc5d18943b38873705DeeE9D13d751B) · [QUSDC](https://mainnet.qie.digital/address/0x3F43DA82eC9A4f5285F10FaF1F26EcA7319E5DA5)

## Current status

Live: has a verified mainnet transaction. Tested on a fork: covered by tests against a copy of QIE mainnet.

| Surface | Status | Evidence |
| --- | --- | --- |
| Mainnet evidence: 17 verified rows, all from the project's own wallets | Live | `docs/EVIDENCE.md`: `deploy`, `verify-link`, `deposit`, `relayed-start`, `paid-call-settlement`, `settle-batch`, `withdraw`, `refund` |
| PaymentRouter: deposit, settle, batch settle, withdraw, refund | Live | `docs/EVIDENCE.md`: `deposit`, `paid-call-settlement`, `settle-batch`, `withdraw`, `refund` |
| Start with QUSDC and no QIE | Live | `docs/EVIDENCE.md`: `relayed-start` |
| Web app: a real payment signed by your own wallet: one wallet, one tool (`token_risk_check`), 0.01 QUSDC, the founder's own spare wallet, 2026-12-02 | Live | `docs/EVIDENCE.md`: `deposit`, `paid-call-settlement`, `settle-batch` |
| Contracts: the fee and changing it, withdraw and refund by signature with no QIE, agent session keys and revoke | Tested on a fork | `test/fork/qusdc.fork.test.ts` |
| Services and agent tools: the paidTool middleware, the facilitator's verify, settle and status, relayed withdrawal and agent authorisation, the payment proxy, the wallet MCP, and the paid-call summary with founder wallets left out | Tested on a fork | `test/fork/mcp.fork.test.ts` |
| Example paid tools | Tested on a fork | `test/fork/tools.fork.test.ts` |
| Evidence checker, and the deploy and smoke scripts | Tested on a fork | `test/fork/live.fork.test.ts` |
| Web app: builder and payer read paths, deposit, withdraw and agent keys, with the real QUSDC | Tested on a fork | `test/fork/web.fork.test.ts` |
| Use from Claude Code and Cursor | Not yet live | — |
| Deployment to QIE testnet | Not yet live | — |
| QIE ID names | Not yet live | — |

The limits that belong with these rows are in [Known limits](#known-limits).

![The evidence page, with the counts and the recorded mainnet rows](docs/images/evidence.png)

![The status page, with the live state of the services](docs/images/status.png)

### What the mainnet rows show

Verified rows in docs/EVIDENCE.md: mainnet 17. All of it is founder-run. The [founder list](docs/founder-wallets.json) is the list of the project's wallets. The list is at version 3 and holds 7 wallets. Of the mainnet rows, 17 are about wallets on that list, so none counts as use by anyone else.

The rows are for the deployment, the router's source, two deposits, a start with no QIE, five paid-call settlements and the batches of four of them, two withdrawals and a refund. They are all about the project's own wallets.

| What happened | Date | QUSDC | Claim |
| --- | --- | --- | --- |
| The router was deployed, and the explorer shows verified source for it | 2026-11-23 | — | `deploy`, `verify-link` |
| The deployer deposited and withdrew | 2026-11-23 | 0.300000 in, 0.148500 out | `deposit`, `withdraw` |
| A start with no QIE, after a gas top-up | 2026-11-26 | 0.020000 | `relayed-start` |
| Calls to `dex_quote`, `contract_lookup` and `token_risk_check` settled | 2026-11-26 | 0.002, 0.005, 0.010 | `paid-call-settlement`, `settle-batch` |
| The builder withdrew | 2026-11-26 | 0.016830 | `withdraw` |
| The payer was refunded | 2026-11-26 | 0.003000 | `refund` |
| A `dex_quote` call settled through the hosted services | 2026-11-30 | 0.002 | `paid-call-settlement` |
| A `token_risk_check` payment from the founder's own spare wallet, through the web app | 2026-12-02 | 0.010 | `deposit`, `paid-call-settlement`, `settle-batch` |

`pnpm evidence:summary`, run on 2026-12-02, found 7 settlement events, each with a founder wallet. It counted 0 outside paid calls, 0 distinct outside payers and 0 distinct outside builders.

**Note on the counts.** The summary found 7 settlement events and the file holds 5 `paid-call-settlement` rows, because the summary counts every settlement event on the router and the file holds only the rows the recorder has verified and added. The two events with no row are of 2026-11-23, at blocks 12119315 and 12119319: one signed by the payer and one by another key, both sent from the payer's own address, which the explorer shows. A `paid-call-settlement` row is for a payment that someone other than its payer, payee and signer submitted. The pattern matches the smoke run in `scripts/live/smoke.ts`, and the go-live guide records only that run's deposit and withdrawal.

**The call of 2026-11-30** went through the hosted services: [`0x084cb6fc8ae736edaca183bdbaa1917335e4de63b0d67ab5950229efb83b6873`](https://mainnet.qie.digital/tx/0x084cb6fc8ae736edaca183bdbaa1917335e4de63b0d67ab5950229efb83b6873). It was between founder wallets, so outside payers are still 0. Its `paid-call-settlement` row of 2026-11-30 shows that the payment settled. The tool's response was shown by the client in that run. The file does not hold that response, and no row shows which server took the call. It holds no `settle-batch` row for this transaction.

The explorer's page for [that transaction](https://mainnet.qie.digital/tx/0x084cb6fc8ae736edaca183bdbaa1917335e4de63b0d67ab5950229efb83b6873) is the source that it settled: it shows success in block 12282250, for a `batchSettle` call sent by the relayer. The file records the settlement, not which server handled it.

**The payment of 2026-12-02** came from the founder's own spare wallet, [`0x15F0c3bDC6bae18c2819483e63F777893561C842`](https://mainnet.qie.digital/address/0x15F0c3bDC6bae18c2819483e63F777893561C842), which the founder states is theirs and which is on the founder list. The founder reports that it paid for `token_risk_check` through the web app's demo, in its Real payment tab, signing with a browser wallet. The file holds the wallet's deposit of 0.010000 QUSDC in block 12317546 ([`0xc6e610919ef802092b2bdc3580a63700a319484fe7f82a3b6bd38f6d8202d910`](https://mainnet.qie.digital/tx/0xc6e610919ef802092b2bdc3580a63700a319484fe7f82a3b6bd38f6d8202d910)) and the settlement of the payment in block 12317558 ([`0x094f94b1656da98c5224dceffb6a7de9a69083d5c366c16d5ac565cdd52ad50c`](https://mainnet.qie.digital/tx/0x094f94b1656da98c5224dceffb6a7de9a69083d5c366c16d5ac565cdd52ad50c)): 0.010000 QUSDC to `0x56fe374A5B45E22040D9EB0bF93D55Fd15B3831E`, of which 0.000100 QUSDC was the fee. Its `paid-call-settlement` row and its `settle-batch` row show that the payment settled, in a batch of one that a third party submitted. They do not show which program signed it, so that it was a browser wallet is the founder's word, and they do not show that the tool ran. It is one wallet, one tool and one payment, and it is the project's own, so outside payers are still 0.

### Hosted services

| Part | Address |
| --- | --- |
| Web app | <https://sluice-psi.vercel.app> |
| Facilitator | <https://sluice-facilitator.vercel.app> |
| Tool server | <https://sluice-tools.vercel.app> |

These are not in the status table, because a row shows a transaction and not which server took a call. The web app's project is named `sluice`, and its production alias is `sluice-psi.vercel.app`. Other addresses that look like it are not this project.

Check the two services yourself, and that they let the web app read their answers. It is read-only:

```powershell
pnpm live:hostcheck --facilitator https://sluice-facilitator.vercel.app --tools https://sluice-tools.vercel.app --origin https://sluice-psi.vercel.app --router 0xf6F4C1Cc954B1798d134750438ada58768978716
```

The latest host-check result, and the capacity of the free plans these services run on: [docs/OPERATIONS.md](docs/OPERATIONS.md#limits-in-detail).

## Safety and tests

| Control | What it does |
| --- | --- |
| Kill switch | The operator stops all queueing, relaying, top-ups and settlement. Reads keep working. |
| Daily caps | The relayer's QIE (default 0.5, ceiling 2) and queued QUSDC per payer (default 50) are capped each day. |
| Fee cap | The contract refuses a fee above 2%. |
| Evidence rule | A row is written only after the recorder reads the transaction from the chain. |

`pnpm test` runs **2107** tests on a local chain. `pnpm test:fork` runs **48** tests against a fork of QIE mainnet. A test fails if these counts are out of date.

| Check | Latest result | Run on (UTC) |
| --- | --- | --- |
| `pnpm test` | 2107 passed, 0 failed | 2026-12-01 09:56 |
| `pnpm test:fork` | 48 passed, 0 failed | 2026-12-01 09:09 |
| `pnpm web:e2e` (browser, local chain) | 122 passed, 0 failed | 2026-12-01 09:44 |
| `pnpm evidence:check` | 17 rows: 17 passed, 0 failed, 0 skipped | 2026-12-02 15:48 |
| `pnpm evidence:summary` | 7 settlement events, all from the project's own wallets: 0 outside paid calls, 0 outside payers, 0 outside builders | 2026-12-02 |
| `pnpm live:vaultcheck` | The vault's code matches this repository's build | 2026-12-01 09:12 |
| Router `solvency()` | Held and owed are equal: 0.003670 QUSDC | 2026-12-01 |

The host check's dated result is in [docs/OPERATIONS.md](docs/OPERATIONS.md#limits-in-detail). The burn power of QUSDC's admin and the lack of an outside review are in [Known limits](#known-limits).

What the tests cover, and the mutation checks: [docs/TESTING.md](docs/TESTING.md).

## Quick start

You need Node 20 or later and pnpm 11. A Hardhat warning on the newest Node versions is noted in [docs/OPERATIONS.md](docs/OPERATIONS.md#node-and-hardhat).

```bash
pnpm install
pnpm compile
pnpm build
pnpm typecheck
pnpm lint
pnpm test
pnpm web:build
pnpm web:start
```

**Verified run order** (run on 2026-12-02 in a clean copy of the repository, in Git Bash, with Node v24.14.0 and pnpm 11.28.11): `pnpm install && pnpm build && pnpm web:dev` for the two-minute path, and `pnpm install && pnpm compile && pnpm build && pnpm typecheck && pnpm lint && pnpm web:build && pnpm web:start` for the full path, which leaves out `pnpm test`. In a clean copy, `pnpm test` failed on the test that every path in docs/LAYOUT.md exists, because `design/reference/` is in `.gitignore` and so is not in a clone.

**Verified run order, again** (run on 2026-12-02 in a clean copy of the repository, in a folder named `claude-test`, in Git Bash, with Node v24.14.0 and pnpm 11.28.11, after three test fixes): `pnpm install && pnpm compile && pnpm build && pnpm typecheck && pnpm lint && pnpm test && pnpm web:build && pnpm web:start`, the whole Quick start with `pnpm test` in it. All 2107 unit tests passed and the demo page answered with status 200. The layout test now accepts a path that `.gitignore` lists, and `design/reference/` is the one such path in the layout. The paragraph above is kept as the record of the earlier run.

| Command | What it does |
| --- | --- |
| `pnpm install` | Installs the exact versions in the lockfile |
| `pnpm compile` | Compiles the contracts |
| `pnpm build` | Compiles the packages and example tools |
| `pnpm typecheck` | Type checks everything |
| `pnpm lint` | Lints the web app and its tests |
| `pnpm test` | Unit tests on a local chain |
| `pnpm test:fork` | Fork tests. Reads QIE's public RPC and sends nothing to it. |
| `pnpm web:content` | Builds the site's content from the documents |
| `pnpm web:build` | Builds the web app, after `pnpm build` |
| `pnpm web:start` | Serves the built web app |
| `pnpm web:dev` | Runs the web app for development |
| `pnpm web:e2e` | Browser tests on a local chain, in Edge |
| `pnpm web:shots` | Screenshots of the web app on a local chain |
| `pnpm mutation:web` | Checks that tests notice changed web logic |
| `pnpm evidence:check` | Re-reads every evidence row from the chain |
| `pnpm evidence:summary` | Counts paid calls, without the project's wallets |
| `pnpm gas:report` | Measures gas on a fork |
| `pnpm verify` | Lint, type check, builds and unit tests |

Running the services, deploying and every guide: [docs/GOING-LIVE.md](docs/GOING-LIVE.md). Trying it as a [builder](docs/TRY-IT-BUILDER.md) or as an [agent owner](docs/TRY-IT-AGENT.md).

## Environment variables

Names only. Copy `.env.example` to `.env`, which is never committed. No value belongs in this repository.

<details>
<summary>All names, and what uses each</summary>

| Name | Used by |
| --- | --- |
| `SLUICE_NETWORK` | live scripts, facilitator, summary |
| `SLUICE_RPC_URL` | live scripts, facilitator, paid tools, wallet MCP, web app server, scripted client |
| `SLUICE_KEY` | live scripts |
| `SLUICE_APPROVE` | live scripts, facilitator, client commands |
| `SLUICE_MAX_QUSDC` | live scripts |
| `SLUICE_MAX_QIE` | live scripts, facilitator |
| `SLUICE_MAX_TX_QIE` | live scripts |
| `SLUICE_TOKEN` | deploy |
| `SLUICE_OWNER` | deploy |
| `SLUICE_FEE_RECIPIENT` | deploy |
| `SLUICE_FEE_BPS` | deploy |
| `SLUICE_RELAYER` | deploy |
| `SLUICE_ROUTER` | smoke, facilitator, paid tools, summary |
| `SLUICE_PAYEE` | smoke, paid tools |
| `SLUICE_RELAYER_KEY` | facilitator |
| `SLUICE_FACILITATOR_PORT` | facilitator |
| `SLUICE_FACILITATOR_URL` | facilitator, paid tools |
| `SLUICE_FACILITATOR_STATE` | facilitator |
| `SLUICE_FACILITATOR_HOST` | facilitator |
| `SLUICE_FACILITATOR_TRUST_PROXY_HOPS` | facilitator |
| `SLUICE_FACILITATOR_KILL_SWITCH` | facilitator |
| `SLUICE_FACILITATOR_KILL_FILE` | facilitator |
| `SLUICE_FACILITATOR_MAX_BODY_BYTES` | facilitator |
| `SLUICE_FACILITATOR_RATE_LIMIT_IP` | facilitator |
| `SLUICE_FACILITATOR_RATE_LIMIT_PAYER` | facilitator |
| `SLUICE_FACILITATOR_MAX_TOPUP_QIE` | facilitator |
| `SLUICE_FACILITATOR_MAX_TOPUP_PER_ADDRESS_QIE` | facilitator |
| `SLUICE_FACILITATOR_LOW_BALANCE_QIE` | facilitator |
| `SLUICE_FACILITATOR_MAX_ONBOARD_QUSDC` | facilitator |
| `SLUICE_FACILITATOR_PAYER_DAILY_QUSDC` | facilitator |
| `SLUICE_FACILITATOR_DAILY_QUSDC` | facilitator |
| `SLUICE_FACILITATOR_SHUTDOWN_MS` | facilitator |
| `SLUICE_FACILITATOR_FLUSH_MS` | facilitator |
| `SLUICE_FACILITATOR_LOG_LEVEL` | facilitator |
| `SLUICE_FACILITATOR_RPC_TIMEOUT_MS` | facilitator |
| `SLUICE_TOOLS_PRICES` | tool server |
| `SLUICE_TOOLS_HOST` | tool server |
| `SLUICE_TOOLS_PORT` | tool server |
| `SLUICE_TOOLS_TRUST_PROXY_HOPS` | tool server |
| `SLUICE_TOOLS_MAX_BODY_BYTES` | tool server |
| `SLUICE_TOOLS_RATE_LIMIT_IP` | tool server |
| `SLUICE_TOOLS_RATE_LIMIT_UNPAID` | tool server |
| `SLUICE_TOOLS_RPC_TIMEOUT_MS` | tool server |
| `SLUICE_TOOLS_LOG_LEVEL` | tool server |
| `SLUICE_AGENT_KEY` | proxy, wallet MCP |
| `SLUICE_CONFIG` | proxy, wallet MCP |
| `SLUICE_EXPLORER_URL` | paid tools, web app server |
| `SLUICE_FROM_BLOCK` | summary, web app server |
| `EVIDENCE_RPC_URL` | evidence check, summary |
| `FORK` | tests |
| `FORK_BLOCK` | tests |
| `SLUICE_FORK_RPC_URL` | tests |
| `SLUICE_COUNT_FILE` | docs test |
| `SLUICE_TEST_DIR` | docs test |
| `GAS_REPORT` | gas report |
| `GAS_PRICE_WEI` | gas report |
| `QIE_PRICE_USD` | gas report |
| `SLUICE_FACILITATOR_CORS_ORIGINS` | facilitator |
| `SLUICE_FACILITATOR_METRICS_TOKEN` | facilitator |
| `SLUICE_FACILITATOR_SWEEP_SECRET` | facilitator on Vercel |
| `SLUICE_REDIS_REST_URL` | facilitator and tool server on Vercel |
| `SLUICE_REDIS_REST_TOKEN` | facilitator and tool server on Vercel |
| `SLUICE_FACILITATOR_SHARED_DATABASE` | facilitator on Vercel |
| `SLUICE_TOOLS_CORS_ORIGINS` | tool server |
| `SLUICE_TOOLS_METRICS_TOKEN` | tool server |
| `NEXT_PUBLIC_ROUTER_ADDRESS` | web app |
| `NEXT_PUBLIC_VAULT_ADDRESS` | web app |
| `NEXT_PUBLIC_CHAIN_ID` | web app |
| `NEXT_PUBLIC_RPC_URL` | web app |
| `NEXT_PUBLIC_FACILITATOR_URL` | web app |
| `NEXT_PUBLIC_TOOLS_URL` | web app |
| `NEXT_PUBLIC_SESSION_CAP_QUSDC` | web app |
| `NEXT_PUBLIC_FROM_BLOCK` | web app |
| `NEXT_PUBLIC_GITHUB_URL` | web app |
| `NEXT_PUBLIC_SITE_URL` | web app |
| `NEXT_PUBLIC_DEV_NETWORKS` | web app |
| `WRITE_FORK_SAMPLE` | fork test |

</details>

## Repository layout

```text
.github/                  the issue form and the five-minute sweeper
apps/
  web/                    the web app
contracts/
  base/                   the EIP-712 domain
  interfaces/             errors and the token interface
  libraries/              signature checks and safe transfers
  test/                   contracts used by tests alone
design/                   palette notes and reference pictures
docs/                     spec, risks, evidence, guides and pictures
examples/
  paid-tools/             three example paid tools
packages/
  facilitator/            verify, settle and relay
  proxy/                  the payment proxy
  sdk/                    paidTool and the payment messages
  wallet-mcp/             the read-only wallet tools
scripts/
  client/                 a scripted client
  evidence/               the evidence recorder
  live/                   deploy, checks and settings
  rehearsal/              the testnet rehearsal
src/                      shared tooling: evidence, claims, summary and guards
test/
  fork/                   tests against a fork of QIE mainnet
  helpers/                what the tests share
  unit/                   tests on a local chain
README.md                 this file
SECURITY.md               limits, risks and how to report a fault
DECISIONS.md              choices made while building, with reasons
package.json              scripts and pinned versions
```

Every file: [docs/LAYOUT.md](docs/LAYOUT.md).

## Known limits

Every limit is here, in one line. The detail behind the hosting, the relayer, the testnet and the Node warning is in [docs/OPERATIONS.md](docs/OPERATIONS.md#limits-in-detail).

| Limit | What it means | Read more |
| --- | --- | --- |
| No outside users yet | Every mainnet row is about the project's own wallets: 0 outside paid calls, 0 outside payers and 0 outside builders (`pnpm evidence:summary`, 2026-12-02). | [What the mainnet rows show](#what-the-mainnet-rows-show), [docs/EVIDENCE.md](docs/EVIDENCE.md) |
| Real MCP clients | The proxy and the wallet MCP have run under a scripted client. The Claude Code and Cursor setups are written and have not been run in either. | [docs/REAL-CLIENT-TEST.md](docs/REAL-CLIENT-TEST.md) |
| A real wallet signing in the web app | Tried once: one wallet, one tool (`token_risk_check`), 0.01 QUSDC, the founder's own spare wallet, 2026-12-02. Browser tests use a stand-in wallet on a local chain. | [docs/RISKS.md](docs/RISKS.md#7-what-was-not-tested) |
| No outside security review | Nobody outside the project has reviewed the contracts or services. They cannot be changed. | [SECURITY.md](SECURITY.md), [/security](https://sluice-psi.vercel.app/security) |
| QUSDC admin burn power | QUSDC's admin can give itself the right to burn any holder's QUSDC, the router's included. Keep balances small. | [SECURITY.md](SECURITY.md#known-risks), [/security](https://sluice-psi.vercel.app/security) |
| Free-plan hosting | The hosted services run on free plans, with a small daily capacity: about 50 to 160 paid calls a day, an estimate that was not measured on the platform. | [docs/OPERATIONS.md](docs/OPERATIONS.md#hosting-capacity) |
| Relayer balance | The relayer's QIE changes by the day. Read it live on the Status page, which also says whether it is low. | [/status](https://sluice-psi.vercel.app/status), [docs/OPERATIONS.md](docs/OPERATIONS.md#the-relayers-balance) |
| Two settlement events without rows | The summary found 7 settlement events and the file holds 5 `paid-call-settlement` rows. The two with no row are of 2026-11-23, blocks 12119315 and 12119319. | [Note on the counts](#what-the-mainnet-rows-show) |
| No testnet deployment | The testnet rehearsal stopped because the addresses held no testnet QIE, and docs/EVIDENCE.md has no testnet row. | [docs/REHEARSAL-LOG.md](docs/REHEARSAL-LOG.md), [docs/OPERATIONS.md](docs/OPERATIONS.md#the-testnet) |
| Node and Hardhat | Hardhat 2.17 prints a warning on the newest Node versions. | [docs/OPERATIONS.md](docs/OPERATIONS.md#node-and-hardhat) |

## Roadmap

These are open items the documents already name. None has a date.

| Item | Where it stands |
| --- | --- |
| Try the proxy in Claude Code and Cursor | The [test kit](docs/REAL-CLIENT-TEST.md) is written. The gap is in [Known limits](#known-limits). |
| Sign in the web app with a real wallet | Done once: one wallet, one tool (`token_risk_check`), 0.01 QUSDC, the founder's own spare wallet, 2026-12-02 ([rows](docs/EVIDENCE.md)). Other wallets and flows: [not tested](docs/RISKS.md#7-what-was-not-tested). |
| Have people outside the project try it | Guides for [builders](docs/TRY-IT-BUILDER.md) and [agent owners](docs/TRY-IT-AGENT.md). |
| Show `.qie` names | Needs a documented on-chain read. |
| Give each hosted service its own database | Named for when there is a [paid plan](docs/RISKS.md#9-hosting-the-facilitator-and-the-tool-server). |

## Built at QIE Hackathon 3.0

- Track: AI and Autonomous Agents, with Commerce as the second story.
- Contracts: on QIE mainnet, with the transactions in [docs/EVIDENCE.md](docs/EVIDENCE.md).
- Written from scratch. Nothing was copied or imported from another project, and no contract library is used.
- What was checked before building: [Prior work](docs/PRIOR-WORK.md).
- The founder's log, a template with no entries yet: [docs/FOUNDER-LOG.md](docs/FOUNDER-LOG.md).

**Libraries and tools**, with the versions pinned in the `package.json` files:

| Library | Version | Used for |
| --- | --- | --- |
| Hardhat | 2.17.4 | Compiling and tests, with Mocha |
| solc | 0.8.24 | The contracts |
| ethers | 6.8.1 | Chain reads, signing and sending |
| @nomicfoundation/hardhat-ethers | 3.0.5 | Tests |
| @nomicfoundation/hardhat-chai-matchers | 2.0.2 | Tests |
| @nomicfoundation/hardhat-network-helpers | 1.0.10 | Tests |
| chai | 4.3.10 | Tests |
| @modelcontextprotocol/sdk | 1.32.2 | MCP servers and clients |
| zod | 3.25.76 | Tool inputs |
| TypeScript | 5.3.3 | Everything but the contracts |
| ts-node | 10.9.2 | Scripts and tests |
| tsconfig-paths | 4.2.0 | Package paths |
| cross-env | 7.0.3 | Script settings |
| Next.js | 16.4.6 | The web app |
| React | 19.3.1 | The web app |
| react-dom | 19.3.1 | The web app |
| @fontsource-variable/urbanist | 5.3.0 | Headings (SIL Open Font Licence) |
| @fontsource-variable/jost | 5.3.0 | Text (SIL Open Font Licence) |
| @fontsource/ibm-plex-mono | 5.3.0 | Addresses (SIL Open Font Licence) |
| @vercel/functions | 3.11.1 | The hosted facilitator |
| playwright-core | 1.64.1 | Browser tests and pictures |
| ESLint | 9.39.5 | Lint |
| @eslint/js | 9.39.5 | Lint |
| typescript-eslint | 8.73.0 | Lint |
| eslint-plugin-react-hooks | 7.1.1 | Lint |
| eslint-plugin-jsx-a11y | 6.10.2 | Accessibility lint |
| globals | 17.14.0 | Lint |
| fengari | 0.1.5 | The test stand-in for Redis scripts |

| Service | Used for |
| --- | --- |
| QIE mainnet and its explorer | The contracts and every recorded transaction |
| Vercel | The web app and both services |
| Upstash Redis | The hosted services' queue, counters and records |
| GitHub Actions | The five-minute sweeper |

**How it was made.** Claude Code (Anthropic) wrote and tested the code with the founder.

### License

MIT. See [LICENSE](LICENSE).
