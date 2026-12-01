# FAQ

Short answers. Each one links to the file with the detail.

## What is Sluice?

Payment middleware that lets MCP builders get paid, with an MCP-compatible wallet so AI agents can pay for the tools and services they use. Agents pay per request on QIE using HTTP 402-style payments, in QUSDC, with no manual subscriptions or API keys.

## How do payments settle?

An agent signs one payment per call. The facilitator checks it, then sends signed payments to the router on QIE in batches.

The router credits the builder, and builders withdraw their earnings anytime.

## What are the fees and caps?

Builders set each price. The router's fee comes from the builder's side and is never above 2%.

The demo page caps what one session deposits. Agent keys carry their own budget and cap per call.

The facilitator also has daily caps on the gas it spends.

## What happens if the facilitator is down?

A paid call that cannot be verified is refused before the tool runs.

A payment queued but not sent in time expires, and the payer is not charged.

Unspent balance stays in the router, and a payer can refund it directly from the contract.

## What does the kill switch do?

The operator can stop the facilitator from queuing, settling, topping up and relaying. Reading still works.

It cannot freeze balances: refunds and withdrawals can go straight to the contract.

## What is verified on-chain?

The router checks each signature, uses each payment once and caps the fee. The vault enforces agent key limits.

Each recorded transaction can be read again from QIE with `pnpm evidence:check`.

## How do I get paid as a builder?

Add the SDK's paywall to your MCP server, set a price and a payee, and run it.

Withdraw your earnings from the builder page whenever you like.

## What are the current limits?

The services run on free hosting plans with daily limits. No outside security review has been done.

Outside payers in the recorded mainnet transactions so far: 0.

The [risks](RISKS.md) page lists the rest, including powers that QUSDC's admin holds.

## Which payment scheme does Sluice use?

Sluice uses its own sluice-intent payment scheme, in the style of HTTP 402. The [spec](SPEC.md) describes it.
