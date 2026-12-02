// Words that appear on more than one page, kept in one place. All copy on the site is plain and specific, and a test scans it (and every
// other string in the app) for claims nothing here can back up.

/** The idea, word for word. It is shown on the landing page and in the page description, and never reworded anywhere. */
export const IDEA =
  "Payment middleware that lets MCP builders get paid, with an MCP-compatible wallet so AI agents can pay for the tools and services they use. Agents pay per request on QIE using HTTP 402-style payments, in QUSDC, with no manual subscriptions or API keys.";

export const IDEA_SENTENCES = [
  "Payment middleware that lets MCP builders get paid, with an MCP-compatible wallet so AI agents can pay for the tools and services they use.",
  "Agents pay per request on QIE using HTTP 402-style payments, in QUSDC, with no manual subscriptions or API keys.",
] as const;

export const SITE_TITLE = "Sluice";
export const SITE_DESCRIPTION = IDEA;

/** The product demo on YouTube. The footer links it. */
export const DEMO_VIDEO_URL = "https://www.youtube.com/watch?v=zvELVn8rNxU";

/** The landing page's three reasons. */
export const WHY_SLUICE = [
  { title: "Both sides covered", body: "A paywall SDK for builders, and a payment proxy and read-only wallet tools for agents." },
  { title: "Made for QUSDC", body: "QUSDC has no permit, so calls are paid from a prepaid balance with one signature each." },
  { title: "Open to checking", body: "The spec, the contracts and each recorded transaction are there to check." },
] as const;

/** The controls named on the landing page's card. The security page says what each is, and what can still go wrong. */
export const SAFETY_CONTROLS = [
  { icon: "power", label: "Kill switch" },
  { icon: "gauge", label: "Daily caps" },
  { icon: "coins", label: "2% fee cap" },
  { icon: "key", label: "No open allowance" },
  { icon: "wallet", label: "Leave any time" },
] as const;

export const QUSDC_FINDING = {
  heading: "QUSDC's admin can burn any holder's balance",
  body: "This risk is in QUSDC, not in Sluice. Read from QIE mainnet on 2026-11-18 with read-only calls: the token has a role, VAULT_ROLE, that allows burning the QUSDC held by any account with no approval from that account, and the account that holds the admin role can grant that role to any address, itself included.",
  facts: [
    ["Token", "0x3F43DA82eC9A4f5285F10FaF1F26EcA7319E5DA5"],
    ["VAULT_ROLE holder (a contract)", "0xdC20F1fee9e03184ddabcCe96F01E3c570E43D45"],
    ["DEFAULT_ADMIN_ROLE holder (an account)", "0xe1acec6312eb701D4A14De700CCec8DeE17a8D28"],
  ],
  tested: "A fork test impersonates the admin, grants it the role and burns QUSDC from an ordinary wallet and from the router. Both work. It was not tried on the live chain, because nothing was sent.",
  advice: "Keep prepaid balances small, refund what is unspent and withdraw earnings often. The contracts cannot remove a power that QUSDC's admin holds.",
  others: [
    "No outside security review has been done.",
    "The contracts cannot be fixed after deployment, so a bug would stay.",
    "A paid server runs the tool before it is paid, so a payer who refunds in between leaves the call unpaid.",
  ],
} as const;

/** What the contracts' owner can and cannot do, as the README states it. A test holds these rows to the README's table. */
export const OWNER_POWERS = [
  ["Can", "Change the fee", "Never above 200 basis points (2%), and it applies to later settlements."],
  ["Can", "Change who is credited the fee", "Fees already credited stay with their holder."],
  ["Cannot", "Move, freeze or take a payer's balance or a builder's earnings", "No function does it."],
  ["Cannot", "Pause, upgrade or replace the contracts", "No proxy, no pause, no delegatecall, no selfdestruct. A test reads the bytecode."],
  ["Cannot", "Change the token, the vault or the owner", "They are fixed at deployment."],
  ["Cannot", "Spend an agent's session", "The router does it, inside the limits the payer set."],
] as const;

/** The facilitator's limits: the default each starts at and the ceiling no setting can pass. A test holds these to packages/facilitator/src/caps.ts. */
export const FACILITATOR_LIMITS = [
  ["QIE the relayer may spend in a day, gas and top-ups together", "0.5 QIE", "2 QIE"],
  ["Highest gas price the relayer pays", "2 gwei", "5 gwei"],
  ["QIE one top-up may carry", "0.001 QIE", "0.0015 QIE"],
  ["QIE sent to one address in a day", "0.001 QIE", "0.003 QIE"],
  ["QUSDC one zero-QIE start may deposit", "10 QUSDC", "100 QUSDC"],
  ["Zero-QIE starts per payer in a day", "1", "3"],
  ["Relayed withdrawals or refunds per account in a day", "3", "10"],
  ["QUSDC one payer may have queued in a day", "50 QUSDC", "1,000 QUSDC"],
  ["QUSDC all payers together may have queued in a day", "500 QUSDC", "10,000 QUSDC"],
  ["Payments in one batch", "50", "50"],
] as const;

/** Limits that apply to someone using this site, as sentences. The cap is the site's own setting, so it is passed in (QUSDC units). */
export function liveLimits(sessionCapUnits: number): string[] {
  const cap = (sessionCapUnits / 1_000_000).toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: 6 });
  return [
    `The demo page lets one session put at most ${cap} QUSDC in the router, and keeps the prepaid balance it tops up at or below that. A single paid call on this site is held to the same ceiling. The wallet page's deposit and the contracts have no such limit; it is the demo's own.`,
    "The fee is taken from the builder's side and is capped in the contract at 2% (200 basis points). A payer pays exactly the price they signed.",
    "An agent key spends only inside the budget, the cap per call, the expiry and the tool list its owner set, and the vault enforces them on chain.",
    "A signed payment can be used once, for the price and the payee it names, and expires within the hour.",
    "No outside security review of the contracts or the services has been done.",
  ];
}
