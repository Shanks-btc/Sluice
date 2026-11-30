// The shape of what is being read, shown while it is read, with the words that say so.
export function Skeleton({ text, lines = 3, testid }: { text: string; lines?: 1 | 2 | 3 | 4; testid?: string }) {
  return (
    <div className="skeleton" data-testid={testid}>
      <p className="muted">{text}</p>
      {Array.from({ length: lines }, (_, i) => (
        <span key={i} className="skeleton-line" aria-hidden="true" />
      ))}
    </div>
  );
}
