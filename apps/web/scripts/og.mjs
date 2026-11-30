// Draws public/og.png, the image a link preview shows, from the design tokens and the brand mark. Run by hand after a change to either:
//   node apps/web/scripts/og.mjs
// It reads the colours from src/design/tokens.css (so the image cannot drift from the site), the fonts from the @fontsource packages and the
// mark from public/brand/mark.svg, renders a page in the system's Edge through playwright-core, and saves a 1200 by 630 PNG. It reaches no
// network.
/* global document */
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const web = join(here, "..");
const require = createRequire(join(web, "package.json"));
const { chromium } = require("playwright-core");

const tokens = readFileSync(join(web, "src", "design", "tokens.css"), "utf8");
const token = (name) => {
  const m = new RegExp(`--${name}:\\s*(#[0-9a-fA-F]{6})`).exec(tokens);
  if (!m) throw new Error(`token --${name} not found`);
  return m[1];
};
const c = { white: token("c-white"), card: token("c-card"), ink: token("c-ink"), ink2: token("c-ink-2"), accent: token("c-accent"), waterA: token("water-a"), waterB: token("water-b"), waterC: token("water-c") };

// The headline of the landing page, and the first sentence of the idea, word for word.
const page = readFileSync(join(web, "src", "app", "page.tsx"), "utf8");
const headline = /<h1 className="display">\s*<span>([^<]+)<\/span>\s*<span>([^<]+)<\/span>/.exec(page);
if (!headline) throw new Error("the headline was not found in the landing page");
const copy = readFileSync(join(web, "src", "content", "copy.ts"), "utf8");
const sentence = /IDEA_SENTENCES = \[\s*"([^"]+)"/.exec(copy)?.[1];
if (!sentence) throw new Error("the idea's first sentence was not found in copy.ts");

const font = (pkg, file) => pathToFileURL(join(dirname(require.resolve(`${pkg}/package.json`)), "files", file)).href;
const mark = pathToFileURL(join(web, "public/brand/mark.svg")).href;

const html = `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{font-family:"Urbanist";font-weight:100 900;src:url("${font("@fontsource-variable/urbanist", "urbanist-latin-wght-normal.woff2")}") format("woff2")}
@font-face{font-family:"Jost";font-weight:100 900;src:url("${font("@fontsource-variable/jost", "jost-latin-wght-normal.woff2")}") format("woff2")}
*{box-sizing:border-box;margin:0}
body{width:1200px;height:630px;position:relative;overflow:hidden;font-family:"Jost",sans-serif;color:${c.ink};background:linear-gradient(180deg,${c.white} 0%,${c.card} 100%)}
.brand{position:absolute;left:80px;top:64px;display:flex;align-items:center;gap:16px;font-family:"Urbanist";font-size:44px;font-weight:500;letter-spacing:-0.02em}
.brand img{width:56px;height:56px}
.pill{position:absolute;right:80px;top:70px;display:flex;align-items:center;gap:10px;padding:10px 22px;border-radius:999px;background:${c.card};border:1px solid ${c.waterA};font-size:20px;font-weight:500;color:${c.ink2}}
.pill i{width:12px;height:12px;border-radius:4px;background:${c.waterA}}.pill i+i{background:${c.accent}}.pill i+i+i{background:${c.waterC}}
h1{position:absolute;left:80px;top:196px;font-family:"Urbanist";font-size:78px;line-height:1.15;font-weight:500;letter-spacing:-0.01em}
h1 span{display:block}
p{position:absolute;left:80px;top:410px;width:760px;font-size:27px;line-height:1.45;color:${c.ink2}}
.shape{position:absolute}
.a{right:-30px;bottom:-20px;width:330px;height:330px;background:linear-gradient(160deg,${c.waterA},${c.waterC});clip-path:polygon(0 0,46% 0,46% 30%,73% 30%,73% 60%,100% 60%,100% 100%,0 100%);opacity:.75;transform:rotate(-6deg)}
.b{right:250px;top:150px;width:120px;height:80px;border-radius:26px;background:${c.waterA};filter:blur(10px);opacity:.6;transform:rotate(-18deg)}
</style></head><body>
<div class="shape b"></div><div class="shape a"></div>
<div class="brand"><img src="${mark}" alt=""> Sluice</div>
<div class="pill"><i></i><i></i><i></i>Payments for MCP tools on QIE</div>
<h1><span>${headline[1]}</span><span>${headline[2]}</span></h1>
<p>${sentence}</p>
</body></html>`;

const dir = mkdtempSync(join(tmpdir(), "sluice-og-"));
const file = join(dir, "og.html");
writeFileSync(file, html);
const browser = await chromium.launch({ channel: "msedge", headless: true, args: ["--disable-gpu"] });
const tab = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await tab.goto(pathToFileURL(file).href);
await tab.evaluate(() => document.fonts.ready);
await tab.screenshot({ path: join(web, "public", "og.png"), clip: { x: 0, y: 0, width: 1200, height: 630 } });
await browser.close();
console.log("og: public/og.png written");
