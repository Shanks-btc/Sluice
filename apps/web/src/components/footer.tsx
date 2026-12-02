// The foot of every page: a call to try a paid call, then one light card with the brand, the links that are not among the five primary
// pages, the contracts this site is set to and the event the project was built for. The GitHub link appears only when the deployer has
// set the repository address.
import Link from "next/link";
import { explorerAddressUrl } from "../lib/networks";
import type { NetworkInfo } from "../lib/networks";
import { DEMO_VIDEO_URL } from "../content/copy";
import { Wordmark } from "./brand";
import { AddressChip } from "./ui/address-chip";
import { ButtonLink } from "./ui/button";
import { GrainShape } from "./ui/grain-shape";

export const FOOTER_LINKS: ReadonlyArray<readonly [href: string, label: string]> = [
  ["/wallet", "Wallet"],
  ["/status", "Status"],
  ["/privacy", "Privacy"],
  ["/terms", "Terms"],
  ["/security", "Security"],
];

export const EVENT_LINE = "Built for QIE Hackathon 3.0";

export type FooterContracts = { router: string | null; vault: string | null; network: NetworkInfo };

export function Footer({ repoUrl, contracts }: { repoUrl: string | null; contracts?: FooterContracts }) {
  const listed = contracts ? ([["Router", contracts.router], ["Vault", contracts.vault]] as const).filter((c): c is readonly ["Router" | "Vault", string] => c[1] !== null) : [];
  return (
    <footer className="footer">
      <section className="cta" aria-labelledby="cta-title">
        <GrainShape kind="step" tone="accent" className="cta-shape cta-shape-left" />
        <GrainShape kind="chevron" tone="sky" className="cta-shape cta-shape-right" />
        <div className="wrap cta-inner">
          <h2 id="cta-title">Let agents pay for your tools.</h2>
          <p>Try one real paid call with your own wallet.</p>
          <ButtonLink href="/demo">Try a paid call</ButtonLink>
        </div>
      </section>
      <div className="wrap">
        <div className="footer-card">
          <div className="footer-top">
            <Link href="/" className="footer-brand" aria-label="Sluice, home">
              <Wordmark />
            </Link>
            <nav className="footer-links" aria-label="More">
              {FOOTER_LINKS.map(([href, label]) => (
                <Link key={href} href={href}>
                  {label}
                </Link>
              ))}
              {repoUrl ? (
                <a href={repoUrl} rel="noopener noreferrer" target="_blank">
                  GitHub
                </a>
              ) : null}
              <a href={DEMO_VIDEO_URL} rel="noopener noreferrer" target="_blank">
                Demo video
              </a>
            </nav>
          </div>
          <div className="footer-bottom">
            <p className="footer-event">{EVENT_LINE}</p>
            {contracts && listed.length > 0 ? (
              <div className="footer-contracts" data-testid="footer-contracts">
                <span className="footer-network">
                  {contracts.network.label} · chain {contracts.network.chainId}
                </span>
                {listed.map(([name, address]) => (
                  <span key={name} className="footer-contract">
                    <span>{name}</span>
                    <AddressChip address={address} url={explorerAddressUrl(address, contracts.network)} label={`${name.toLowerCase()} address`} />
                  </span>
                ))}
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </footer>
  );
}
