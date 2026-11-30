// The site's fonts, loaded with next/font and served from this site. The files are the Latin subsets in the @fontsource packages, so nothing
// is fetched from a font service, at build time or in the browser (the Content Security Policy allows fonts from this origin only).
// Urbanist for headings, Jost for text, IBM Plex Mono for amounts, addresses and code. All three are under the SIL Open Font Licence 1.1.
// Imported only by the root layout and the last-resort error page: next/font works only inside the Next.js build.
import localFont from "next/font/local";

const heading = localFont({
  src: "../../node_modules/@fontsource-variable/urbanist/files/urbanist-latin-wght-normal.woff2",
  weight: "100 900",
  display: "swap",
  variable: "--nf-heading",
});

const body = localFont({
  src: "../../node_modules/@fontsource-variable/jost/files/jost-latin-wght-normal.woff2",
  weight: "100 900",
  display: "swap",
  variable: "--nf-body",
});

const mono = localFont({
  src: [
    { path: "../../node_modules/@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-400-normal.woff2", weight: "400", style: "normal" },
    { path: "../../node_modules/@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-500-normal.woff2", weight: "500", style: "normal" },
  ],
  display: "swap",
  variable: "--nf-mono",
  // The width-matched fallback next/font makes is measured against a proportional face, which suits a monospaced one badly: the one named
  // here is defined in src/styles/base.css.
  adjustFontFallback: false,
  fallback: ["Mono Fallback", "ui-monospace", "Menlo", "monospace"],
});

/** The classes that set the three --nf-* names, for <html>. */
export const fontClasses = `${heading.variable} ${body.variable} ${mono.variable}`;
