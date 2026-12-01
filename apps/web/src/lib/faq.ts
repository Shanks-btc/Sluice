// The questions and answers of docs/FAQ.md, one by one, for the list on the landing page. The same file is the page at /docs/faq, so the
// two cannot differ.

export type FaqItem = { question: string; answer: string };

/** Each "## " heading is a question, and what follows it up to the next one is its answer, as Markdown. */
export function faqItems(markdown: string): FaqItem[] {
  return markdown
    .replace(/\r\n/g, "\n")
    .split(/^## /m)
    .slice(1)
    .map((part) => {
      const [question = "", ...rest] = part.split("\n");
      return { question: question.trim(), answer: rest.join("\n").trim() };
    });
}
