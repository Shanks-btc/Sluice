# Prior work

## What this rests on

What follows uses only what [docs/PREBUILD-VERIFICATION.md](PREBUILD-VERIFICATION.md) shows, read from the chain, the explorer and GitHub on 2026-11-19. Where that file shows nothing, the table says unknown. Per-call prices, prepaid balances and spending caps are shared ideas: others on QIE and in x402 have parts of them.

## The comparison

| Other work | What the pre-build check shows | How Sluice differs | Unknown |
| --- | --- | --- | --- |
| PayEndpoint suite on QIE mainnet (AgentRegistry, MandateVault, PayEndpoint, SettlementRouter and others) | Deployed 2026-09-16 and verified. Its own comments say price-per-call, pre-funded mandates, per-call and daily caps, and "the on-chain settlement leg of the x402-style HTTP flow". Usage seen: a one-day smoke test (PayEndpoint 8 transactions on 2026-09-17). | The check read contracts and comments. Sluice adds the parts around a contract: an SDK for MCP servers, a facilitator, a payment proxy, a wallet MCP, a written spec and tests against the real QUSDC. | Whether that suite has an SDK, a facilitator or an MCP layer. Not checked. |
| Meter402Policy and TurnpikeAllowance | Meter402Policy was deployed 2026-11-19 with 14 transactions, 12 of them QUSDC transfers. TurnpikeAllowance (setPolicy, revokeAgent, deposit, withdraw) followed hours later. | The check shows contract activity only. Sluice's own contracts and packages are in this repository. | How either contract settles, and anything off-chain. Not read. |
| Semilla1 Guard | 5 transactions on QIE mainnet. Its README says it is a port of a NEAR project. | Sluice is written from scratch, not ported from another project. | What its guard enforces. Not read. |
| Leash (`arvindcr4/leash-qie`) | A spending vault with caps, expiry, allowlist and revoke, MIT licence, 2026-08-03. | The session limits overlap with Leash's: budget, per-call cap, expiry, allowed tools and revoke. Sluice adds the signed-intent payment, the batch settlement and the MCP packages. | Whether Leash has an MCP layer. Not checked. |
| QIE AgentPay | A read-only Telegram bot so far. | Sluice's wallet MCP and proxy are MCP programs. | Its plans. |
| QIE Wallet MCP (official) | Read-only, six tools, no sign-in, "does not sign or send transactions". | Sluice's proxy pays with a session key inside a budget. Sluice's wallet MCP has no signing tool either. | Whether QIE will add payment tooling. QIE has announced none. |
| x402 `batch-settlement` and `exact` | `batch-settlement` is a scheme seen in Coinbase's Bazaar with 312 accepts entries. None of the 49 networks listed there is QIE. x402's published contracts cannot run on QIE: QUSDC has no permit or EIP-3009 and QIE has no Permit2. | Sluice's scheme, `sluice-intent`, uses a prepaid balance in a router and a signed intent, and it batches settlement. It follows the x402 MCP message format. [The spec](SPEC.md) says how it relates to x402. | How `batch-settlement` works inside. Not examined. |
| Vercel `x402-mcp` and Cloudflare Agents SDK `paidTool` | A USD price per call, on Base. Adoption numbers: could not be checked. | Sluice's `paidTool` prices in QUSDC on QIE and uses the same wire shape. | Their usage. |
