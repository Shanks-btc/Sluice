"use client";
// The last resort, for a failure in the root layout itself. It brings its own page frame, fonts and stylesheets.
import "../design/tokens.css";
import "../styles/base.css";
import "../styles/ui.css";
import "../styles/site.css";
import "../styles/pages.css";
import { fontClasses } from "./fonts";

export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en" className={fontClasses}>
      <body>
        <title>Sluice: the site could not be shown</title>
        <main className="wrap-narrow state-page" data-testid="global-error">
          <p className="eye">Something went wrong</p>
          <h1>The site could not be shown</h1>
          <p className="muted">Nothing was sent from your wallet. Try again in a moment.</p>
          <div className="row">
            <button type="button" className="btn btn-dark" onClick={reset}>
              Try again
            </button>
          </div>
        </main>
      </body>
    </html>
  );
}
