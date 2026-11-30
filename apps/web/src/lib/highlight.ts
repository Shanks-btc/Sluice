// A small colouring of a TypeScript or JavaScript sample: comments, strings, numbers and keywords, each as a run of text with a kind. It
// only ever splits the text: joined back together the runs are the sample, character for character, and a test holds it to that.
export type TokenKind = "plain" | "comment" | "string" | "keyword" | "number";
export type CodeToken = { kind: TokenKind; text: string };

const KEYWORDS = new Set([
  "as", "async", "await", "break", "case", "catch", "class", "const", "continue", "default", "do", "else", "enum", "export", "extends", "false",
  "finally", "for", "from", "function", "if", "import", "in", "instanceof", "let", "new", "null", "of", "return", "static", "switch", "this",
  "throw", "true", "try", "type", "typeof", "undefined", "var", "void", "while",
]);

// In order: a line comment, a block comment, a quoted or backquoted string, a word, a number. Anything else is plain.
const PATTERN = /(\/\/[^\n]*)|(\/\*[\s\S]*?\*\/)|("(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|`(?:[^`\\]|\\[\s\S])*`)|([A-Za-z_$][\w$]*)|(\d[\d_.]*)/g;

export function highlight(code: string): CodeToken[] {
  const out: CodeToken[] = [];
  const add = (kind: TokenKind, text: string) => {
    const last = out[out.length - 1];
    if (last && last.kind === kind && kind === "plain") last.text += text;
    else out.push({ kind, text });
  };
  let at = 0;
  for (const m of code.matchAll(PATTERN)) {
    const start = m.index ?? at; // a match from matchAll always says where it starts
    if (start > at) add("plain", code.slice(at, start));
    const [text, line, block, string, word, number] = m;
    if (line !== undefined || block !== undefined) add("comment", text);
    else if (string !== undefined) add("string", text);
    else if (word !== undefined) add(KEYWORDS.has(word) ? "keyword" : "plain", text);
    else if (number !== undefined) add("number", text);
    at = start + text.length;
  }
  if (at < code.length) add("plain", code.slice(at));
  return out;
}
