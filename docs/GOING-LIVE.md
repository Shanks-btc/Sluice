# Going live

Everything the founder needs to put Sluice on a QIE network and to check what happened is here as scripts and documents. Claude Code (Anthropic) wrote and tested the code with the founder. The testnet rehearsal read endpoints and balances and stopped. The mainnet transactions recorded so far are in [docs/EVIDENCE.md](EVIDENCE.md), and a surface is marked Live only when that file holds a verified mainnet row for it.

| To do this | Read |
| --- | --- |
| Rehearse the whole flow on the testnet, with a token that has no value (one command, `pnpm rehearsal:testnet`, or the manual steps) | [docs/REHEARSAL.md](REHEARSAL.md) |
| See what the automated testnet rehearsal did, and what it needs next | [docs/REHEARSAL-LOG.md](REHEARSAL-LOG.md) |
| See what read-only calls to mainnet returned (the chain, QUSDC and its roles re-read, the gas price, the funding needed), and the two addresses made for the mainnet run | [docs/MAINNET-PREFLIGHT.md](MAINNET-PREFLIGHT.md) |
| See the whole mainnet path run in order on a local fork with throwaway keys (a simulation, not mainnet), with the gas of each step against GAS.md | [docs/MAINNET-DRYRUN-LOG.md](MAINNET-DRYRUN-LOG.md) |
| Tick through the mainnet go-live on the day: the accounts and which seeds to back up offline, the order of operations, what to check on the explorer, what to do if a step fails, how to redeploy, and the facts to record | [docs/MAINNET-GO-LIVE.md](MAINNET-GO-LIVE.md) |
| Deploy to mainnet, with a funding plan from the measured gas, and the places to stop | [docs/MAINNET-RUNBOOK.md](MAINNET-RUNBOOK.md) |
| Run the facilitator and the tool server on your own computer against mainnet, start a payer with no QIE, pay three calls, withdraw and refund (a local run, not a hosted product) | [docs/LOCAL-MAINNET-RUN.md](LOCAL-MAINNET-RUN.md) |
| Host the facilitator and the tool server on Railway: the click-by-click steps, the exact variables (which are public, which are secret, which you fill in), the kill switch drill and how to roll back | [docs/HOSTING-RAILWAY.md](HOSTING-RAILWAY.md) |
| Host everything on Vercel: the facilitator and the tool server as functions sharing one Redis database, with what that gives up (the variables you type, which are secrets, the sweeper in GitHub, both kill switches, the free plan's daily commands, and the limits that were not checked on the platform), then the web app and its `NEXT_PUBLIC_` values | [docs/HOSTING-VERCEL.md](HOSTING-VERCEL.md) |
| Make one paid call through the hosted services, have the recorder write it down, and check the file (it spends 0.002 QUSDC) | [docs/HOSTED-PAID-CALL.md](HOSTED-PAID-CALL.md) |
| Host the facilitator: a queue that survives a restart, a kill switch, caps and limits | [docs/DEPLOY-FACILITATOR.md](DEPLOY-FACILITATOR.md) |
| Host the demo tool server over HTTP, with limits on callers | [docs/DEPLOY-TOOL-SERVER.md](DEPLOY-TOOL-SERVER.md) |
| Run the two services day to day: checks, alerts, the kill-switch drill, backups, key rotation, incidents | [docs/OPERATIONS.md](OPERATIONS.md) |
| Review the terms and the privacy notice before launch (drafts that a lawyer has to check) | [docs/TERMS.md](TERMS.md), [docs/PRIVACY.md](PRIVACY.md) |
| Try the proxy from Claude Code and Cursor | [docs/REAL-CLIENT-TEST.md](REAL-CLIENT-TEST.md) |
| Try it as a tool builder, in about ten minutes | [docs/TRY-IT-BUILDER.md](TRY-IT-BUILDER.md) |
| Try it as the owner of an agent, in about ten minutes | [docs/TRY-IT-AGENT.md](TRY-IT-AGENT.md) |
| Draft messages to a builder, a payer and a developer community | [docs/OUTREACH.md](OUTREACH.md) |
| Watch the product demo | [Sluice demo on YouTube](https://www.youtube.com/watch?v=zvELVn8rNxU) |

Not yet rehearsed on the testnet: `pnpm rehearsal:testnet` stopped at its balance check on 2026-11-20 because both testnet addresses held no QIE, and nothing has been sent to the testnet. `docs/EVIDENCE.md` has verified mainnet rows for the deployment, the router's source, a deposit, a start with no QIE, four paid-call settlements and the batches of three of them, two withdrawals and a refund, all about the project's own wallets. One of those settlements was a call through the hosted services. Once the rehearsal has run to the end on the testnet with a token that has no value, this paragraph should say so, and [docs/REHEARSAL-LOG.md](REHEARSAL-LOG.md) will hold what it showed.

The commands, all of which read the chain with read-only methods unless they say otherwise:

```bash
pnpm rehearsal:testnet
pnpm live:preflight
pnpm live:facts
pnpm live:funding
pnpm live:golive:plan
pnpm live:hostcheck
pnpm live:balances
pnpm live:vaultcheck
pnpm live:wire
pnpm mainnet:dryrun
pnpm live:verify
pnpm live:test-token
pnpm live:new-key
pnpm evidence:record
pnpm client:smoke
pnpm client:owner
pnpm client:call
pnpm mutation:live
```

- `pnpm rehearsal:testnet` does the whole rehearsal on the testnet (chain 1983) from two throwaway keys, one step after another, and keeps its place in a git-ignored state file so that a second run carries on. It stops and prints an address and an amount when an address needs testnet QIE, sends no transaction that could cost more than 0.05 QIE, refuses any node that does not report chain 1983, and calls no faucet. It sends nothing on mainnet. Unlike most commands in this list, it sends transactions, on the testnet.
- `pnpm live:preflight` asks QIE's public RPC (rpc1 to rpc5, probed together, using the earliest that answers with the right chain id) whether the chain, QUSDC, the gas price, the balances and, after a deploy, the router are as they should be, and answers GO or NO-GO. It holds no key and sends nothing.
- `scripts/live/deploy.ts` and `scripts/live/smoke.ts` take `--dry-run`, which prints each transaction's destination, value, decoded call and estimated cost and sends nothing.
- `scripts/live/deploy.ts` and `scripts/live/smoke.ts` refuse an option they do not know, so a mistyped `--dry-run` is an error and never a real run. Every script that sends asks the node which chain it is on before it reads or sends anything. The deploy also takes `--relayer`, and it refuses an owner or a fee recipient that is the zero address, the deployer key's own address or the relayer's address (on mainnet it needs the relayer's address, so the check cannot be left out), refuses a token address that holds no contract or whose token does not have six decimals, and uses a fee of 100 basis points if none is set.
- `pnpm live:verify` submits the router's source to the explorer and then asks the explorer whether it shows the router as verified. It always writes the files for verifying by hand first. It submits nothing for the vault, which the router's constructor creates, and does not ask the explorer about it. On 2026-11-26 the explorer accepted a one-off submission for the vault of the 2026-11-23 deployment and showed verified source for it: [docs/EXPLORER-VAULT-INVESTIGATION.md](EXPLORER-VAULT-INVESTIGATION.md) has what was tried and the explorer's answers. No row of `docs/EVIDENCE.md` records that.
- `pnpm live:vaultcheck` is read-only (four RPC methods, no key). It reads the vault's address from the router, reads the code at that address, and compares its hash with the compiled AgentVault of this repository, with the six values the constructor writes into the code filled in (the router's address, and the EIP-712 name hash, version hash, chain id, the vault's own address and the domain separator). It also checks that the vault names the router as its router and that the code's own metadata names solc 0.8.24. It prints the settings to build it again: solc v0.8.24+commit.e11b9ed9, the optimizer on at 200 runs, the Shanghai EVM. After `pnpm install` and `pnpm compile`, `SLUICE_NETWORK=mainnet pnpm live:vaultcheck --router <the router's address from docs/EVIDENCE.md>` is the one command that reproduces the check. It writes no row in `docs/EVIDENCE.md`, and it shows that the code is the compiled one, not that the code is free of faults.
- `pnpm live:facts` reads QUSDC's roles, supply and burn power from mainnet again, at one block, with read-only calls, and says whether they still match what [docs/RISKS.md](RISKS.md) states. The pre-flight check runs the same comparison as a warning.
- `pnpm live:funding` is read-only. It reads the gas price, QIEDEX's QUSDC/WQIE pool and the balances of the two addresses it is given, and prints, with the block and the time it read them at, the QIE each address needs (from the gas in docs/GAS.md, times a margin of 3), the QUSDC the funded run needs, what buying it from the pool would cost at 10, 25 and 100 QUSDC with the formula, and one total. It reads no price in dollars and states none.
- `pnpm live:golive:plan --owner <address> --fee-recipient <address> --payer <address>` is read-only, and needs `SLUICE_NETWORK=mainnet`. It checks the five addresses of the go-live (those three, the deployer and the relayer): each well-formed with its checksum capitals, none the zero address, all different, none of the owner, the fee recipient or the payer holding a contract, and the payer holding no QIE (a warning if it does, because the start with no QIE is what the run proves). It refuses any chain but 1990. Then it prints the whole sequence as PowerShell with the addresses filled in and, for each step, what it spends, whether it can be undone and the caps to set. It runs none of it and prints no key: the deployer's and the relayer's addresses come from `--deployer` and `--relayer`, or from their key files, which it reads for the address only. A row in `docs/EVIDENCE.md`, not this plan, is what shows that a step happened on mainnet.
- `pnpm live:hostcheck --facilitator <https address> --tools <https address>` is read-only: its only request is `GET /health`, on each hosted service. It prints PASS, WARN or FAIL per line: that each answered 200 with JSON and holds no 32-byte value (a key would look like one), that the chain is 1990, that the router is the one in `deployment.json` (or `--router`), that the facilitator's kill switch is off and its relayer holds QIE above zero, and that the tool server is on mainnet with a payee and priced tools. A low relayer balance is a warning. With `--origin <the web app's origin>` it also asks each service, as a page on that origin and then as a page on an origin that is not listed, whether it may read the answer, which is how a wildcard is caught. It sends nothing to the chain and holds no key. What it reported for the hosted services is under [Current status](../README.md#current-status).
- `pnpm live:wire --network mainnet` turns `deployment.json` into three git-ignored settings files (`.env.mainnet.facilitator`, `.env.mainnet.tool-server`, `.env.mainnet.web`) with no key in them, leaves empty what only you can know (so the program that reads the file refuses to start until it is filled in), and prints which values are public, which are secrets you make, and which are yours to fill in.
- `pnpm mainnet:dryrun` runs the mainnet scripts in order on a local fork of QIE mainnet, with throwaway keys and the facilitator and the tool server as separate processes, and writes [docs/MAINNET-DRYRUN-LOG.md](MAINNET-DRYRUN-LOG.md). It is a simulation: nothing is sent to any network.
- `pnpm live:test-token` deploys a token with no value, to the testnet only, and refuses mainnet.
- `pnpm evidence:record` writes every row in `docs/EVIDENCE.md`, and no one adds one by hand. It reads the transaction back from the chain, checks that it shows what the claim says, and refuses and writes nothing if it does not. A row carries its network, and a row from a test run or the testnet cannot be read as mainnet proof.
- `pnpm client:smoke` is a script that uses the official MCP client to make one paid call through the proxy and prints every step. It is a script, not an MCP application.
- `pnpm client:call` makes one paid call with the payer's own key, with no agent session and no proxy. It needs `SLUICE_APPROVE=paid-call` and `SLUICE_MAX_QUSDC`, signs only for an offer that names this router, QUSDC, the payee given with `--payee` and an amount inside the cap, and only if the key is the address given with `--from`. While the tool server cannot yet say whether the payment settled, or gives no answer, it sends the same signed payment again, up to three times, and it never signs a second one. It then waits for the facilitator to settle the payment. `--show-response` prints the tool's whole answer. It sends no transaction.
- `pnpm live:balances --address 0x...` is read-only (four RPC methods, no key): the QIE and QUSDC each address holds, and its prepaid balance and earnings in the router.
- `pnpm client:owner` lets an owner with QUSDC and no QIE put QUSDC in the router (`start`), authorise an agent key (`authorize`), and take earnings out (`withdraw`) or an unspent balance back (`refund`), by signing: the facilitator submits each and pays the gas. It waits up to two and a half minutes for the facilitator's answer, and says so when a signed request may still be carried out.
- `pnpm mutation:live` changes one condition at a time in the go-live code and reports whether a test failed for each.

What has not been tried: the Docker images were not built (the build steps were run one by one outside Docker), the real explorer's verification endpoints were tried from this repository for the vault only (2026-11-26; the tests use a stand-in), no real MCP client such as Claude Code or Cursor has been used, no real wallet other than the founder's own spare wallet has signed in the web app (that one signed a single `token_risk_check` payment of 0.01 QUSDC on 2026-12-02, its rows are in [docs/EVIDENCE.md](EVIDENCE.md), and which wallet program it was is not recorded), and no one outside the project is known to have used Sluice. [docs/FOUNDER-LOG.md](FOUNDER-LOG.md) has blank checkboxes for each live step, for the founder to tick on the day each one is done.

## Running the programs

The programs, after `pnpm build`. Each reads its settings from the environment or a config file; see [Environment variables](../README.md#environment-variables).

```bash
pnpm start:facilitator
pnpm start:paid-tools
pnpm start:proxy -- --config sluice.config.json
pnpm start:wallet -- --config sluice.config.json
```

The scripts in `scripts/live/` are for the founder to run. Each refuses to start without `SLUICE_APPROVE` set to its own name and a network chosen, and each stops at a spending cap (10 QUSDC and 5 QIE by default, never above 100 QUSDC or 50 QIE). The facilitator holds to the same rule against mainnet or testnet.

```bash
pnpm exec ts-node scripts/live/deploy.ts
pnpm exec ts-node scripts/live/smoke.ts
```
