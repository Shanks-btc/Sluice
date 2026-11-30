import { ButtonLink } from "../components/ui/button";
import { GrainShape } from "../components/ui/grain-shape";

export default function NotFound() {
  return (
    <div className="state-page-wrap">
      <GrainShape kind="gate" tone="sky" className="head-shape" />
      <div className="wrap-narrow state-page" data-testid="not-found">
        <p className="state-code mono">404</p>
        <h1>That page is not here</h1>
        <p className="muted">The address may be mistyped, or the page may have moved. These are the places to start.</p>
        <div className="row">
          <ButtonLink href="/">Back to the start</ButtonLink>
          <ButtonLink href="/docs" variant="soft">
            Read the docs
          </ButtonLink>
        </div>
      </div>
    </div>
  );
}
