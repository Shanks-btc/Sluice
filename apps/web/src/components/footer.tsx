// The footer: the brand and what the project is, four link columns, the contracts this site is set to, and a line of small print. The GitHub
// link appears only when the deployer has set the repository address.
import Link from "next/link";
import { explorerAddressUrl } from "../lib/networks";
import type { NetworkInfo } from "../lib/networks";
import { Wordmark } from "./brand";
import { AddressChip } from "./ui/address-chip";
import { ButtonLink } from "./ui/button";

type FooterLink = readonly [href: string, label: string];

const COLUMNS: ReadonlyArray<{ heading: string; links: readonly FooterLink[] }> = [
  {
    heading: "Product",
    links: [
      ["/#how", "How it works"],
      ["/demo", "Demo"],
      ["/builder", "For builders"],
      ["/wallet", "Wallet and budgets"],
    ],
  },
  {
    heading: "Docs",
    links: [
      ["/docs", "All documents"],
      ["/docs/spec", "The spec"],
      ["/docs/connect-a-client", "Connect an MCP client"],
      ["/docs/gas", "Gas and cost"],
      ["/docs/decisions", "Decisions"],
    ],
  },
  {
    heading: "Proof",
    links: [
      ["/evidence", "Evidence"],
      ["/status", "Status"],
      ["/docs/risks", "Risks"],
    ],
  },
  {
    heading: "Legal",
    links: [
      ["/security", "Security and limits"],
      ["/terms", "Terms"],
      ["/privacy", "Privacy"],
    ],
  },
];

export type FooterContracts = { router: string | null; vault: string | null; network: NetworkInfo };

/** `deployed` is whether the evidence file holds a mainnet `Deployed` row: the footer's line about the chain follows it. */
export function Footer({ repoUrl, deployed, contracts }: { repoUrl: string | null; deployed: boolean; contracts?: FooterContracts }) {
  const year = new Date().getUTCFullYear();
  const listed = contracts ? ([["Router", contracts.router], ["Vault", contracts.vault]] as const).filter((c): c is readonly ["Router" | "Vault", string] => c[1] !== null) : [];
  return (
    <footer className="footer">
      <div className="wrap">
        <div className="ftop">
          <div className="fbrand">
            <Link href="/" aria-label="Sluice, home">
              <Wordmark />
            </Link>
            <p>
              Payment middleware for MCP tools, on QIE, in QUSDC.{" "}
              {deployed ? "The contracts are on QIE mainnet: the evidence page lists what is recorded there." : "Not deployed to a QIE network yet."}
            </p>
            <ButtonLink href="/demo" variant="dark" size="sm" className="btn-footer">
              Try the demo
            </ButtonLink>
            {repoUrl ? (
              <a className="fgit" href={repoUrl} rel="noopener noreferrer" target="_blank">
                GitHub
              </a>
            ) : null}
          </div>
          <div className="fcols">
            {COLUMNS.map((c) => (
              <nav key={c.heading} aria-labelledby={`f-${c.heading}`}>
                <h2 id={`f-${c.heading}`}>{c.heading}</h2>
                {c.links.map(([href, label]) => (
                  <Link key={href} href={href}>
                    {label}
                  </Link>
                ))}
              </nav>
            ))}
          </div>
        </div>
        {contracts && listed.length > 0 ? (
          <div className="fcontracts" data-testid="footer-contracts">
            <span className="fcontracts-title">
              Contracts on {contracts.network.label}, chain {contracts.network.chainId}
            </span>
            {listed.map(([name, address]) => (
              <span key={name} className="fcontract">
                <span>{name}</span>
                <AddressChip address={address} url={explorerAddressUrl(address, contracts.network)} label={`${name.toLowerCase()} address`} />
              </span>
            ))}
          </div>
        ) : null}
        <div className="fbot">
          <span>© {year} Sluice. MIT licence.</span>
          <span>Built for QIE Hackathon 3.0.</span>
          <span>Code written and tested by Claude Code, Anthropic&apos;s coding agent.</span>
          <span>An independent scheme, not an official x402 one.</span>
        </div>
      </div>
    </footer>
  );
}
