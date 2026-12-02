# Security

What limits what can go wrong, what can still go wrong, and how to report a fault.

- No outside security review has been done.
- The contracts cannot be changed after deployment, so a bug would stay.
- Every statement and the test behind it is in [docs/RISKS.md](docs/RISKS.md).
- The site's [/security](https://sluice-psi.vercel.app/security) page shows the main points.
- A walkthrough of the product: [demo video](https://www.youtube.com/watch?v=zvELVn8rNxU).

## Report a fault

Open an issue in the repository. Never put a private key, a seed phrase or a signed payment in it. If the fault could move funds, ask in the issue for a private channel before giving details.

**Reporting a fault:** the repository has an issue form, [I tried Sluice](.github/ISSUE_TEMPLATE/i-tried-sluice.yml), for what did not work. Its reports are public, as the form says.

## What the contracts' owner can and cannot do

| | Power | How it is limited |
| --- | --- | --- |
| Can | Change the fee | Never above 200 basis points (2%), and only for later settlements. |
| Can | Change who is credited the fee | Fees already credited stay with their holder. |
| Cannot | Move, freeze or take a payer's balance or a builder's earnings | No function does it. |
| Cannot | Pause, upgrade or replace the contracts | No proxy, no pause, no `delegatecall`, no `selfdestruct`. A test reads the bytecode. |
| Cannot | Change the token, the vault or the owner | They are fixed at deployment. |
| Cannot | Spend an agent's session | Only the router can, inside the limits the payer set. |

A payer can refund an unspent balance, and a builder can withdraw earnings, at any time, with no delay and no approval. A person with no QIE can do either by signing a request that a relayer submits.

## Agent keys

| Limit | Where it is enforced |
| --- | --- |
| A total budget | The vault, on chain. The proxy refuses earlier. |
| A cap on each call | The vault, on chain. The proxy refuses earlier. |
| An expiry | The vault, on chain. The proxy refuses earlier. |
| Up to 32 allowed builder and tool pairs | The vault, on chain. The proxy refuses earlier. |
| Revoke at any time | The vault. It takes effect in the block it lands in. |

- There is no daily cap on an agent key. The facilitator has daily caps of its own.
- A stolen agent key can spend what is left of its budget, inside these limits, until it expires or is revoked.
- A payer's own key has no limit beyond the prepaid balance. Keep that balance small.
- The web app and the SDK approve exactly the amount of a deposit, never an open allowance.

## Where the keys are

| Part | Holds a signing key? | What the key can do |
| --- | --- | --- |
| Your wallet | Your owner key | Deposit, authorise and revoke agents, refund. |
| Payment proxy, on the agent's machine | The agent's session key | Sign payments inside the owner's limits. |
| Wallet MCP | No. It reads the agent key variable to learn the address, and keeps no key. | Nothing. It has no tool that signs. |
| Tool server | No. It holds a payee address. | Nothing. |
| Web app | No. Your wallet signs. | Nothing. |
| Facilitator's relayer | A gas key, holding QIE | Pay gas, submit signed requests, top up a start with no QIE, inside hard caps. |
| Router owner | The owner key of the contracts | Change the fee, up to 2%, and the fee recipient. |

## Kill switch and daily caps

The kill switch belongs to whoever runs the facilitator. It can be set in the environment, by a file on a server, or by a key in the database. While it is on, nothing new is queued, relayed, topped up or settled. Reads keep working. It cannot stop a refund or a withdrawal that you send yourself.

| Cap | Default | Ceiling in code |
| --- | --- | --- |
| QIE the relayer may spend in a day, gas and top-ups together | 0.5 QIE | 2 QIE |
| Highest gas price the relayer pays | 2 gwei | 5 gwei |
| QIE one top-up may carry | 0.001 QIE | 0.0015 QIE |
| QIE sent to one address in a day | 0.001 QIE | 0.003 QIE |
| QUSDC one zero-QIE start may deposit | 10 QUSDC | 100 QUSDC |
| Zero-QIE starts per payer in a day | 1 | 3 |
| Relayed withdrawals or refunds per account in a day | 3 | 10 |
| QUSDC one payer may have queued in a day | 50 QUSDC | 1,000 QUSDC |
| QUSDC all payers together may have queued in a day | 500 QUSDC | 10,000 QUSDC |
| Payments in one batch | 50 | 50 |

A setting can lower a cap. No setting can raise one above its ceiling.

## Known risks

### QUSDC's admin can burn any holder's balance

This risk is in QUSDC, not in Sluice. It covers your wallet and the router's own tokens.

| Fact, read from QIE mainnet on 2026-11-18 | Value |
| --- | --- |
| Token | `0x3F43DA82eC9A4f5285F10FaF1F26EcA7319E5DA5` |
| `VAULT_ROLE` holder, a contract. The role allows `burn(address,uint256)`. | `0xdC20F1fee9e03184ddabcCe96F01E3c570E43D45` |
| `DEFAULT_ADMIN_ROLE` holder, an account. It can grant that role to any address. | `0xe1acec6312eb701D4A14De700CCec8DeE17a8D28` |

A fork test impersonates the admin, grants itself the role and burns QUSDC from an ordinary wallet and from the router. Both work. It was not tried on the live chain. Keep prepaid balances small, refund what is unspent and withdraw earnings often. The contracts cannot remove this power.

### Other limits

| Risk | What it means |
| --- | --- |
| A tool runs before it is paid | With the SDK's default order, a payer who refunds between the check and the settlement leaves the call unpaid. The hosted tool server releases its answer after settlement, but the tool has still run. |
| A leaked relayer key | The thief can spend the relayer's QIE, delay requests and submit valid signed requests. It cannot move anyone's QUSDC. Turn the kill switch on and rotate the key. |
| A facilitator that declines | `settle` is open to anyone, so the payer or the builder can submit a signed payment. |
| The hosted services share one database token | A fault in the tool server, or a leaked token, could read or change what the facilitator keeps, including its counters. The relayer key is not in the database. |
| Free hosting plans | An estimate of about 50 to 160 paid calls a day, not measured on the platform. |
| Tried once | A real wallet signing in the web app: one wallet, one tool (`token_risk_check`), 0.01 QUSDC, the founder's own spare wallet, 2026-12-02. Its rows are in [docs/EVIDENCE.md](docs/EVIDENCE.md). Nothing else in the web app is recorded as tried with a real wallet. |
| Not tried | Real MCP clients, use by anyone outside the project, and the testnet. |
