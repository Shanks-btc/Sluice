# Questions and answers

Short answers. Each one links to the file with the detail.

## What is Sluice?

Payment middleware that lets MCP builders get paid, with an MCP-compatible wallet so AI agents can pay for the tools and services they use. Agents pay per request on QIE using HTTP 402-style payments, in QUSDC, with no manual subscriptions or API keys.

## Do I need a subscription or an API key?

No. A paid call is covered by one signed message and a prepaid QUSDC balance in the router.

## What does a call cost?

The builder sets each tool's price. The payer is debited exactly the signed amount. The router's fee comes out of the builder's side and is never above 2%.

## Can I take a deposit back?

Yes. A payer can take back any unspent balance at any time, with no delay.

## Which wallets work?

The web app asks for QIE Wallet or MetaMask in the browser. It never asks for a private key or a seed phrase.

## Is this the x402 standard?

No. It is an independent scheme, not an official x402 scheme. The [spec](SPEC.md) lists the differences.

## Has anyone used it?

The [evidence file](EVIDENCE.md) lists each recorded transaction. The evidence page says how many of those rows come from the project's own wallets.

## What are the risks?

QUSDC's admin can burn any holder's balance, including the router's, so keep deposits small. No outside security review of the contracts or the services has been done. Read the [risks](RISKS.md).
