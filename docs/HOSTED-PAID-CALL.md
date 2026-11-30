# One paid call through the hosted services

The block in step 3 makes one paid `dex_quote` call to the hosted tool server on QIE mainnet, shows the answer and the settlement transaction, has the recorder write the row into [EVIDENCE.md](EVIDENCE.md) once the chain shows the payment, and then checks and counts the file. **It spends real money:** 0.002 QUSDC from the payer's prepaid balance in the router. The facilitator's relayer pays the gas.

What has happened on mainnet is what [EVIDENCE.md](EVIDENCE.md) records. Its `dex_quote` settlement of 2026-11-30 came from a call through the hosted services, between the founder wallets below: the row shows that the payment settled, and the tool's response was shown by the client in that run. A test runs the blocks of steps 2 and 3 with a stand-in in place of `pnpm`.

| | |
| --- | --- |
| Tool server | `https://sluice-tools.vercel.app` |
| Facilitator | `https://sluice-facilitator.vercel.app` |
| Router | `0xf6F4C1Cc954B1798d134750438ada58768978716` |
| Payer | `0xef20188F9AB8E4eAF35E0b65C1386981F5aC039C` |
| Payee (the builder) | `0x56fe374A5B45E22040D9EB0bF93D55Fd15B3831E` |
| Price of `dex_quote` | 0.002 QUSDC, and the block refuses to pay more |

## What you need

- Windows PowerShell, opened in the repository's folder, after `pnpm install` and `pnpm compile`. Without the compiled contracts, `evidence:check` skips the deployment's row.
- The file `payer-mainnet.key` in that folder: the payer's key on one line, `0x` and 64 characters. Git ignores every `*.key` file. The blocks read it into one command's environment and clear it again. They never print it. Do not type or paste a key into a terminal.
- At least 0.002 QUSDC in the payer's prepaid balance in the router. Step 1 shows it.

## Step 1: look first

Both commands are read-only. Nothing is signed and nothing is spent.

```powershell
& {
  $env:SLUICE_NETWORK = "mainnet"
  pnpm live:balances --router 0xf6F4C1Cc954B1798d134750438ada58768978716 --address 0xef20188F9AB8E4eAF35E0b65C1386981F5aC039C
  pnpm live:hostcheck --facilitator https://sluice-facilitator.vercel.app --tools https://sluice-tools.vercel.app --origin https://sluice-psi.vercel.app --router 0xf6F4C1Cc954B1798d134750438ada58768978716
  Remove-Item Env:SLUICE_NETWORK
}
```

Expect `0 failed` from the host check. A warning that the relayer's balance is low does not stop a call.

Look at `prepaid in router` on the balance line. If it is 0.002000 or more, go to step 3. If it is less, do step 2 first. On 2026-11-30, at block 12281584, the payer held 0.033000 QUSDC in its wallet and 0.000000 in the router, so step 2 came first.

## Step 2: put 0.002 QUSDC into the router

Only if step 1 showed less than 0.002000. The payer signs an approval and a deposit, and the facilitator sends the wallet the little QIE they need beyond what it holds, then broadcasts them. The QUSDC stays the payer's, and a refund brings back what is not spent. A wallet gets one such start in a UTC day.

```powershell
& {
  if (-not (Test-Path .\payer-mainnet.key)) { Write-Host "Stop: payer-mainnet.key is not in this folder. Nothing was run."; return }
  Remove-Item Env:SLUICE_RPC_URL -ErrorAction SilentlyContinue
  $nodeOptions = $env:NODE_OPTIONS
  try {
    $env:NODE_OPTIONS = "--dns-result-order=ipv4first --no-network-family-autoselection"
    $env:SLUICE_NETWORK = "mainnet"
    $env:SLUICE_ROUTER = "0xf6F4C1Cc954B1798d134750438ada58768978716"
    $env:SLUICE_FACILITATOR_URL = "https://sluice-facilitator.vercel.app"
    $env:SLUICE_APPROVE = "owner-setup"
    $env:SLUICE_MAX_QUSDC = "0.002"
    $env:SLUICE_KEY = (Get-Content .\payer-mainnet.key -Raw -ErrorAction Stop).Trim()
    pnpm client:owner start --from 0xef20188F9AB8E4eAF35E0b65C1386981F5aC039C --amount 0.002
  } finally {
    Remove-Item Env:SLUICE_KEY, Env:SLUICE_APPROVE, Env:SLUICE_MAX_QUSDC, Env:SLUICE_NETWORK, Env:SLUICE_ROUTER, Env:SLUICE_FACILITATOR_URL -ErrorAction SilentlyContinue
    $env:NODE_OPTIONS = $nodeOptions
  }
}
```

Expect `done: 0.002000 QUSDC is in the router`. Then run step 1 again.

- The last line may suggest recording a start with no QIE (`relayed-start`). The recorder refuses that claim for this wallet, which already holds a little QIE. To record the deposit, use `--claim deposit` with the deposit's transaction and leave out `--topup`. It is not needed for step 3.
- If it says no answer came back, the transactions may still be carried out. Look with step 1 before you try again.

## Step 3: the paid call

Paste the whole block at once. **Each time you run it, it signs a new payment.**

```powershell
& {
  $keyFile = ".\payer-mainnet.key"
  if (-not (Test-Path .\package.json)) { Write-Host "Stop: open PowerShell in the repository's folder. Nothing was run."; return }
  if (-not (Test-Path $keyFile)) { Write-Host "Stop: $keyFile is not in this folder. Nothing was run."; return }
  $router = "0xf6F4C1Cc954B1798d134750438ada58768978716"
  $names = "SLUICE_KEY", "SLUICE_APPROVE", "SLUICE_MAX_QUSDC", "SLUICE_NETWORK", "SLUICE_ROUTER", "SLUICE_FACILITATOR_URL", "SLUICE_RPC_URL", "EVIDENCE_RPC_URL", "SLUICE_FROM_BLOCK"
  $names | ForEach-Object { Remove-Item "Env:$_" -ErrorAction SilentlyContinue }
  $nodeOptions = $env:NODE_OPTIONS
  try {
    $env:NODE_OPTIONS = "--dns-result-order=ipv4first --no-network-family-autoselection"
    $env:SLUICE_NETWORK = "mainnet"
    $env:SLUICE_ROUTER = $router
    $env:SLUICE_FACILITATOR_URL = "https://sluice-facilitator.vercel.app"
    # The one paid call. The key is in the environment for this command only.
    try {
      $env:SLUICE_APPROVE = "paid-call"
      $env:SLUICE_MAX_QUSDC = "0.002"
      $env:SLUICE_KEY = (Get-Content $keyFile -Raw -ErrorAction Stop).Trim()
      pnpm client:call --server https://sluice-tools.vercel.app/mcp --from 0xef20188F9AB8E4eAF35E0b65C1386981F5aC039C --payee 0x56fe374A5B45E22040D9EB0bF93D55Fd15B3831E --tool dex_quote --arg tokenIn=QIE --arg tokenOut=0x3F43DA82eC9A4f5285F10FaF1F26EcA7319E5DA5 --arg amountIn=1 --show-response | Tee-Object -Variable paidCall
    } finally {
      Remove-Item Env:SLUICE_KEY, Env:SLUICE_APPROVE, Env:SLUICE_MAX_QUSDC -ErrorAction SilentlyContinue
    }
    # The settlement transaction: only the client's own line counts.
    $settled = [regex]::Match(($paidCall -join "`n"), '(?m)^settlement: settled, transaction (0x[0-9a-fA-F]{64})\r?$')
    if (-not $settled.Success) { Write-Host "No settled payment was shown, so nothing was recorded. Read the lines above before you run this again: every run signs a new payment."; return }
    $tx = $settled.Groups[1].Value
    Write-Host "Settlement transaction: $tx"
    # The recorder reads the chain, and writes the row only if the chain shows the payment.
    $recorded = $false
    foreach ($attempt in 1..5) {
      pnpm evidence:record --claim paid-call-settlement --tx $tx --network mainnet --router $router --tool dex_quote
      if ($LASTEXITCODE -eq 0) { $recorded = $true; break }
      if ($attempt -lt 5) { Start-Sleep -Seconds 15 }
    }
    if (-not $recorded) { Write-Host "Not recorded. The payment has settled, so do not run this block again. Record it with: pnpm evidence:record --claim paid-call-settlement --tx $tx --network mainnet --router $router --tool dex_quote"; return }
    # Read every row back from the chain, then count.
    pnpm evidence:check
    $checked = $LASTEXITCODE
    $env:SLUICE_FROM_BLOCK = "12119118"
    pnpm evidence:summary
    Write-Host "Done. Settlement $tx. evidence:check exit code $checked, evidence:summary exit code $LASTEXITCODE."
  } finally {
    $names | ForEach-Object { Remove-Item "Env:$_" -ErrorAction SilentlyContinue }
    $env:NODE_OPTIONS = $nodeOptions
  }
}
```

## What you should see

1. `signed a payment of 0.002000 QUSDC to 0x56fe374A5B45E22040D9EB0bF93D55Fd15B3831E for dex_quote`, with the payment's id.
2. `the tool answered:`, then `response:` and the whole quote, each line behind a bar.
3. `settlement: settled, transaction 0x...`, then `Settlement transaction: 0x...`.
4. `recorded 1 row for the paid-call-settlement claim on mainnet`.
5. From `evidence:check`, a `PASS` for every row and `0 failed, 0 skipped`.
6. From `evidence:summary`, the counts. This call is not counted as a paid call: the payer and the payee are on [the founder list](founder-wallets.json), so the summary leaves it out.
7. `Done.` with both exit codes `0`.

## If something goes wrong

| What you see | What it means | What to do |
| --- | --- | --- |
| `refused:`, with a prepaid balance below the price | Nothing was signed. | Do step 2. |
| `the call failed before anything was signed` | Nothing was signed. | Check the connection and step 1, then run the block again. |
| `sending the same payment again (1 of 3)` | The server cannot yet say whether the payment settled, or did not answer. No new payment is signed. | Wait. |
| `so there is no result. Do not pay a second time` | The payment may have been taken. | Read the `settlement:` line under it. If it says settled, the block records it. If not, open the status address it printed a few minutes later. |
| `settlement: expired` or `failed` | The payer was not charged by that payment. | Find out why before running the block again. |
| `Not recorded.` | The payment settled and the recorder could not confirm it. | Run the command it printed. Do not run the block again. |
| `evidence:check` reports a `SKIPPED` row | A node could not be read. | Run `pnpm evidence:check` again later. A skipped row is not a pass. |

## What the row shows, and what it does not

A `paid-call-settlement` row shows that a signed payment for `dex_quote` was settled on mainnet by someone other than its payer, its payee and its signer. It does not show which server took the call or that the tool ran: the lines on your screen show that, and they are not part of the file. If another person's `dex_quote` payment settled in the same batch, the recorder writes a row for it too, with that payer's address.

The block records the settlement row only. To record the batch as well, once for each transaction, run `pnpm evidence:record --claim settle-batch --tx 0xTheTransactionHash --network mainnet --router 0xf6F4C1Cc954B1798d134750438ada58768978716` with the transaction the block showed.

## After the row is recorded

`pnpm test` will then report pages that are out of date: the count and the list of rows in the [README](../README.md), and what [RISKS.md](RISKS.md) and [OUTREACH.md](OUTREACH.md) say is recorded. The tests count the figures from `docs/EVIDENCE.md`, so a failure says what is expected now. Change the words to what the rows show, run `pnpm web:content`, then `pnpm test`, and commit `docs/EVIDENCE.md` with them.
