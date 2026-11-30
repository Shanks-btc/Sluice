// A long page's list of its own sections: beside the text on a wide screen, above it on a narrow one.
export function PageToc({ items }: { items: ReadonlyArray<{ id: string; text: string }> }) {
  if (items.length === 0) return null;
  return (
    <nav className="page-toc" aria-label="On this page">
      <p className="page-toc-title">On this page</p>
      <ol>
        {items.map((h) => (
          <li key={h.id}>
            <a href={`#${h.id}`}>{h.text}</a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
