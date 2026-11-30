// docs/HOSTED-PAID-CALL.md spends real money when a person pastes it, so its blocks are held to the code and then run: the addresses and
// the cap, the options each command takes, and, in Windows PowerShell with a stand-in in place of `pnpm`, what happens to the key, when
// the recorder is run, and what stops it. Nothing here touches a network or a host, and the key file is a throwaway one in a temp folder.
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect } from "chai";
import { main as owner } from "../../scripts/client/owner-setup";
import { main as paidCall } from "../../scripts/client/paid-call";
import { parseArgs as recorderArgs } from "../../scripts/evidence/record";
import { DEFAULT_PRICES } from "../../examples/paid-tools/src";
import { QUSDC_ADDRESS } from "../../src/guard";

const ROOT = join(__dirname, "..", "..");
const read = (path: string): string => readFileSync(join(ROOT, path), "utf8").replace(/\r\n/g, "\n");
const PAGE = read("docs/HOSTED-PAID-CALL.md");
const BLOCKS = [...PAGE.matchAll(/^```powershell\n([\s\S]*?)^```$/gm)].map((m) => m[1] as string);
const [LOOK, DEPOSIT, CALL] = BLOCKS as [string, string, string];

const PAYER = "0xef20188F9AB8E4eAF35E0b65C1386981F5aC039C";
const BUILDER = "0x56fe374A5B45E22040D9EB0bF93D55Fd15B3831E";
const ROUTER = "0xf6F4C1Cc954B1798d134750438ada58768978716";
const TX = `0x${"5c".repeat(32)}`;
const FAKE_KEY = `0x${"7e".repeat(32)}`;
const SETTLED = `settlement: settled, transaction ${TX}`;

/** The arguments of a block's `pnpm <name>` line, with the pipe after it left off and the block's own variables filled in. */
function argvOf(block: string, name: string): string[] {
  const line = block.split("\n").find((l) => l.trim().startsWith(`pnpm ${name} `));
  if (!line) throw new Error(`no pnpm ${name} line`);
  return (line.split(" | ")[0] as string).trim().split(" ").slice(2).map((a) => (a === "$router" ? ROUTER : a === "$tx" ? TX : a));
}

describe("The hosted paid call: the page's blocks, held to the code", () => {
  it("has three blocks, in plain ASCII, with no key in them, and every pnpm command is a script", () => {
    expect(BLOCKS).to.have.length(3);
    const scripts = (JSON.parse(read("package.json")) as { scripts: Record<string, string> }).scripts;
    for (const block of BLOCKS) {
      expect(block, "Windows PowerShell reads a pasted block as it stands").to.match(/^[\x09\x0a\x20-\x7e]+$/);
      expect(block).to.not.match(/0x[0-9a-fA-F]{64}/);
      expect(block).to.not.contain("||").and.not.contain("&&");
      for (const m of block.matchAll(/\bpnpm ([a-z][\w:-]*)/g)) expect(scripts, m[1]).to.have.property(m[1] as string);
    }
    expect(read(".gitignore")).to.match(/^\*\.key$/m);
  });

  it("names the addresses the evidence file and the guides have, the three hosted addresses, and the tool's price as the cap", () => {
    for (const address of [PAYER, BUILDER, ROUTER]) {
      expect(PAGE).to.contain(`\`${address}\``);
      expect(read("docs/LOCAL-MAINNET-RUN.md")).to.contain(address);
    }
    expect(argvOf(CALL, "client:call")).to.deep.equal([
      "--server", "https://sluice-tools.vercel.app/mcp", "--from", PAYER, "--payee", BUILDER, "--tool", "dex_quote",
      "--arg", "tokenIn=QIE", "--arg", `tokenOut=${QUSDC_ADDRESS}`, "--arg", "amountIn=1", "--show-response",
    ]);
    expect(CALL).to.contain('$env:SLUICE_FACILITATOR_URL = "https://sluice-facilitator.vercel.app"').and.contain(`$router = "${ROUTER}"`);
    expect(DEFAULT_PRICES.dex_quote).to.equal("0.002");
    for (const block of [DEPOSIT, CALL]) expect(block).to.contain(`$env:SLUICE_MAX_QUSDC = "${DEFAULT_PRICES.dex_quote}"`);
    expect(argvOf(DEPOSIT, "client:owner")).to.deep.equal(["start", "--from", PAYER, "--amount", DEFAULT_PRICES.dex_quote]);
    expect(LOOK).to.contain("--origin https://sluice-psi.vercel.app").and.not.contain("SLUICE_KEY");
    expect(read("docs/EVIDENCE.md")).to.contain(`| ${ROUTER} |`);
  });

  it("gives every command options the program takes", async () => {
    const lines: string[] = [];
    const environment = { SLUICE_NETWORK: "mainnet", SLUICE_ROUTER: ROUTER, SLUICE_FACILITATOR_URL: "https://sluice-facilitator.vercel.app", SLUICE_MAX_QUSDC: "0.002" };
    // With no approval, each program reads its whole command line and then stops, before it opens anything.
    expect(await paidCall(argvOf(CALL, "client:call"), environment, { log: (l) => lines.push(l) })).to.equal(1);
    expect(lines.join("\n")).to.contain("set SLUICE_APPROVE=paid-call");
    lines.length = 0;
    expect(await owner(argvOf(DEPOSIT, "client:owner"), environment, { log: (l) => lines.push(l) })).to.equal(1);
    expect(lines.join("\n")).to.contain("set SLUICE_APPROVE=owner-setup");
    expect(recorderArgs(argvOf(CALL, "evidence:record"))).to.deep.include({ claim: "paid-call-settlement", tx: TX, network: "mainnet", router: ROUTER, tool: "dex_quote", dryRun: false });
  });

  it("uses the key only to sign: it is read from the file into the environment, and never written out", () => {
    for (const block of [DEPOSIT, CALL]) {
      const mentions = block.split("\n").map((l) => l.trim()).filter((l) => l.includes("SLUICE_KEY"));
      for (const line of mentions) expect(line).to.match(/^(\$env:SLUICE_KEY = \(Get-Content \S+ -Raw -ErrorAction Stop\)\.Trim\(\)|Remove-Item Env:SLUICE_KEY, .*|\$names = "SLUICE_KEY", .*)$/);
      expect(block).to.contain("payer-mainnet.key");
    }
  });
});

const hasPowerShell = spawnSync("powershell.exe", ["-NoProfile", "-NonInteractive", "-Command", "exit 0"], { timeout: 60_000 }).status === 0;

(hasPowerShell ? describe : describe.skip)("The hosted paid call: the blocks run in Windows PowerShell, with a stand-in for pnpm", function () {
  this.timeout(120_000);
  type Ran = { calls: Array<{ command: string; seen: string }>; after: string; clean: string; out: string };

  /**
   * Runs one block in a folder of its own. The stand-in writes down each command and what the environment held at that moment, prints
   * `output` for the client commands, and fails the recorder `recorderFails` times.
   */
  function run(block: string, options: { output?: string[]; recorderFails?: number; keyFile?: boolean } = {}): Ran {
    const dir = mkdtempSync(join(tmpdir(), "sluice-hosted-call-"));
    try {
      writeFileSync(join(dir, "package.json"), "{}");
      if (options.keyFile !== false) writeFileSync(join(dir, "payer-mainnet.key"), `${FAKE_KEY}\r\n`);
      writeFileSync(join(dir, "output.txt"), (options.output ?? []).join("\r\n"));
      const script = [
        `Set-Location -LiteralPath '${dir.replace(/'/g, "''")}'`,
        "function Start-Sleep { }",
        "function pnpm {",
        "  $key = if ($env:SLUICE_KEY -eq $null) { 'none' } elseif ($env:SLUICE_KEY.Length -eq 66) { 'set' } else { 'wrong' }",
        '  Add-Content -LiteralPath calls.log -Value "$($args -join \' \')`tkey=$key approve=$env:SLUICE_APPROVE cap=$env:SLUICE_MAX_QUSDC from=$env:SLUICE_FROM_BLOCK rpc=$env:SLUICE_RPC_URL"',
        "  $global:LASTEXITCODE = 0",
        "  if ($args[0] -like 'client:*') { Get-Content -LiteralPath output.txt }",
        `  if ($args[0] -eq 'evidence:record' -and @(Get-Content -LiteralPath calls.log | Where-Object { $_ -like 'evidence:record*' }).Count -le ${options.recorderFails ?? 0}) { $global:LASTEXITCODE = 2 }`,
        "}",
        'Add-Content -LiteralPath calls.log -Value "before`t$env:NODE_OPTIONS"',
        block,
        'Add-Content -LiteralPath calls.log -Value "after`tkey=$env:SLUICE_KEY approve=$env:SLUICE_APPROVE cap=$env:SLUICE_MAX_QUSDC network=$env:SLUICE_NETWORK router=$env:SLUICE_ROUTER from=$env:SLUICE_FROM_BLOCK node=$env:NODE_OPTIONS"',
      ].join("\r\n");
      writeFileSync(join(dir, "run.ps1"), script);
      const env = { ...process.env, NODE_OPTIONS: "--max-old-space-size=512", SLUICE_RPC_URL: "https://left-over.example" };
      const done = spawnSync("powershell.exe", ["-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-File", join(dir, "run.ps1")], { cwd: dir, env, encoding: "utf8", timeout: 90_000 });
      expect(done.status, `${done.stdout}\n${done.stderr}`).to.equal(0);
      const written = readFileSync(join(dir, "calls.log"), "utf8").split(/\r?\n/).filter(Boolean).map((l) => l.split("\t") as [string, string]);
      const marked = (name: string) => written.find(([command]) => command === name)?.[1] ?? "";
      // The session's own NODE_OPTIONS, which the block must put back as it found them.
      const before = marked("before");
      expect(before).to.contain("--max-old-space-size=512");
      expect(done.stdout + done.stderr, "the key is never shown").to.not.contain(FAKE_KEY.slice(2));
      const calls = written.filter(([c]) => c !== "before" && c !== "after").map(([command, seen]) => ({ command, seen }));
      return { calls, after: marked("after"), clean: `key= approve= cap= network= router= from= node=${before}`, out: done.stdout.replace(/\r?\n/g, " ") };
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  }
  const names = (r: Ran) => r.calls.map((c) => c.command.split(" ")[0]);

  it("records a settled payment, then checks and counts, and holds the key for the one call and no longer", () => {
    const r = run(CALL, { output: ["the tool answered: {}", SETTLED, "record it: ..."] });
    expect(names(r), r.out).to.deep.equal(["client:call", "evidence:record", "evidence:check", "evidence:summary"]);
    expect(r.calls[0]?.seen).to.equal("key=set approve=paid-call cap=0.002 from= rpc=");
    for (const later of r.calls.slice(1)) expect(later.seen, later.command).to.match(/^key=none approve= cap= /);
    expect(r.calls[1]?.command).to.equal(`evidence:record --claim paid-call-settlement --tx ${TX} --network mainnet --router ${ROUTER} --tool dex_quote`);
    expect(r.calls[3]?.seen).to.contain("from=12119118");
    expect(r.after).to.equal(r.clean);
    expect(r.out).to.contain(`Settlement transaction: ${TX}`).and.contain("evidence:check exit code 0, evidence:summary exit code 0.");
  });

  it("records nothing unless the client's own line says it settled", () => {
    for (const output of [
      ["settlement: not known"],
      [`settlement: expired, transaction ${TX}`],
      [`  | ${SETTLED}`, "settlement: not known"], // a server's answer that tries to look like the client's line
      [`the call did not go through: ${SETTLED}`],
      [`${SETTLED} and more`],
      ["settlement: settled"],
      [],
    ]) {
      const r = run(CALL, { output });
      expect(names(r), output.join(" / ")).to.deep.equal(["client:call"]);
      expect(r.after).to.equal(r.clean);
      expect(r.out).to.contain("No settled payment was shown, so nothing was recorded.");
    }
  });

  it("asks the recorder again when the chain cannot be read yet, and never pays again to get a row", () => {
    const late = run(CALL, { output: [SETTLED], recorderFails: 2 });
    expect(names(late)).to.deep.equal(["client:call", "evidence:record", "evidence:record", "evidence:record", "evidence:check", "evidence:summary"]);
    const never = run(CALL, { output: [SETTLED], recorderFails: 99 });
    expect(names(never)).to.deep.equal(["client:call", ...Array<string>(5).fill("evidence:record")]);
    expect(never.out).to.contain("Not recorded. The payment has settled, so do not run this block again.").and.contain(`--tx ${TX}`);
    expect(never.after).to.equal(never.clean);
  });

  it("runs nothing without the key file", () => {
    for (const block of [CALL, DEPOSIT]) {
      const r = run(block, { keyFile: false });
      expect(r.calls).to.deep.equal([]);
      expect(r.out).to.match(/Stop: .*payer-mainnet\.key is not in this folder\. Nothing was run\./);
    }
  });

  it("deposits only the call's price, holds the key for that command, and leaves nothing set", () => {
    const r = run(DEPOSIT, { output: ["done: 0.002000 QUSDC is in the router"] });
    expect(r.calls.map((c) => c.command)).to.deep.equal([`client:owner start --from ${PAYER} --amount 0.002`]);
    expect(r.calls[0]?.seen).to.equal("key=set approve=owner-setup cap=0.002 from= rpc=");
    expect(r.after).to.equal(r.clean);
  });
});
