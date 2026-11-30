// The technology this project is built with and runs on, as names in text. No company logo is shown, and nothing here is an endorsement.
import { Icon } from "./ui/icons";
import type { IconName } from "./ui/icons";

export const BUILT_WITH: ReadonlyArray<{ name: string; what: string; icon: IconName }> = [
  { name: "QIE", what: "the chain", icon: "layers" },
  { name: "QUSDC", what: "the token", icon: "coins" },
  { name: "EIP-712", what: "signed intents", icon: "key" },
  { name: "Next.js", what: "this site", icon: "braces" },
  { name: "Vercel", what: "hosting", icon: "server" },
  { name: "Upstash", what: "the services' database", icon: "queue" },
];

export function TrustStrip() {
  return (
    <section className="trust" aria-labelledby="trust-title">
      <div className="wrap">
        <h2 id="trust-title" className="trust-title">
          What it is built with
        </h2>
        <ul className="trust-list">
          {BUILT_WITH.map((b) => (
            <li key={b.name}>
              <Icon name={b.icon} size={22} />
              <span className="trust-name">{b.name}</span>
              <span className="trust-what">{b.what}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
