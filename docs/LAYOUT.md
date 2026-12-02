# Repository layout

Every source file, with what it is for. The [README](../README.md#repository-layout) has the folders.

```text
AGENTS.md                         the working rules for this repository
DECISIONS.md                      the decisions made while building, with reasons
LICENSE                           MIT
README.md                         this file
SECURITY.md                       what limits what can go wrong, the known risks and how to report a fault
hardhat.config.ts                 compiler and network setup
package.json                      scripts and pinned dependencies
pnpm-lock.yaml                    exact dependency versions
pnpm-workspace.yaml               the packages, and install scripts that are not approved to run
tsconfig.base.json                TypeScript settings the packages build with
tsconfig.json                     TypeScript settings for typechecking and the tests
.env.example                      environment variable names
.gitignore                        files kept out of git
eslint.config.mjs                 lint rules for the web app and its tests
.dockerignore                     what a Docker build may see: no keys, no queue files, no installed packages
.gitattributes                    keeps text files LF in the working tree, and binary and key-like files untouched
.vercelignore                     what an upload to Vercel from a working folder leaves out: key files, settings files, the deployment record
.github/
  ISSUE_TEMPLATE/
    i-tried-sluice.yml            the form for reporting what happened when someone tried Sluice
  workflows/
    sluice-drain.yml              asks a facilitator on Vercel every five minutes to settle what is queued
apps/
  web/
    public/
      brand/
        mark.svg                  the Sluice mark
        wordmark.svg              the Sluice wordmark
      og.png                      the link-preview image, drawn by scripts/og.mjs
      theme-init.js               applies the saved theme before the page paints
    scripts/
      og.mjs                      draws og.png from the tokens and the mark
    snippets/
      wrap-tool.ts                the SDK call in the builder's guide, type-checked by a test
    src/
      app/
        api/
          risk/
            route.ts              the read-only risk check route
          status/
            route.ts              the status readings as JSON: GET only, rate-limited
        builder/
          page.tsx                the builder dashboard page
        demo/
          page.tsx                the demo page
        docs/
          [slug]/
            page.tsx              one rendered document
          page.tsx                the list of documents
        evidence/
          page.tsx                the evidence page
        privacy/
          page.tsx                the privacy notice, from docs/PRIVACY.md
        security/
          page.tsx                the limits, the owner's powers and the QUSDC market's depth
        status/
          page.tsx                whether the services are answering
        terms/
          page.tsx                the terms of use, from docs/TERMS.md
        wallet/
          page.tsx                the payer and agent budget page
        error.tsx                 the error page
        fonts.ts                  the three fonts, loaded with next/font
        global-error.tsx          the last-resort error page
        icon.svg                  the favicon
        layout.tsx                the page frame, the metadata and the nonce
        not-found.tsx             the 404 page
        page.tsx                  the landing page
      components/
        brand.tsx                 the mark and the wordmark
        builder-dashboard.tsx     earnings, settlements and withdraw
        builder-tools.tsx         the hosted tool server's tools and prices, and the builder's test call
        demo-body.tsx             the demo page's body: the real payment, the sandbox, the read-only panels
        demo-facilitator.tsx      the panel that reads a facilitator
        demo-simulation.tsx       the simulated walkthrough
        demo-tabs.tsx             the two tabs, Real payment and Sandbox (no funds)
        doc-view.tsx              the documents' sidebar, contents and text
        evidence-rows.tsx         one network's rows, with the chips that show one claim type
        evidence-view.tsx         the evidence tables and the counts
        flow-dialog.tsx           the review step before a wallet opens
        footer.tsx                the call to try a paid call, and the footer card
        health-cards.tsx          a card for each service, from a status reading
        history-panel.tsx         a wallet's history from the chain, with pages and a CSV file
        home/                     
          flow-steps.tsx          one paid call in five steps
          previews.tsx            the framed pieces of the product on the landing page
        legal-doc.tsx             a legal document without the repository's draft line
        live-demo.tsx             connect, balances, a small deposit and a paid call
        nav.tsx                   the navigation and the theme toggle
        network-status.tsx        the header's status light
        page-head.tsx             the heading of a page
        paid-call-dialog.tsx      the review before a call is signed, and what happened
        paid-call-panel.tsx       choosing a tool, paying for it and following it to settlement
        payer-dashboard.tsx       balances, agent keys and their flows
        proof-strip.tsx           real transactions from the evidence file
        prose-enhancer.tsx        copy buttons and section links on a rendered document
        providers.tsx             the settings, the wallet and the chain reader
        risk-panel.tsx            the token risk check
        security-view.tsx         the security page's body
        status-badge.tsx          the status badges, and the contracts' mainnet addresses
        status-section.tsx        the live status and where each part stands, on /status and /evidence
        status-view.tsx           the status page's body
        tool-picker.tsx           choosing a priced tool, with chips and a search box
        ui/                       
          address-chip.tsx        an address with copy and explorer buttons
          button.tsx              the four kinds of button
          chip.tsx                filter chips
          code-block.tsx          a code sample with a copy button
          empty-state.tsx         what is shown when there is nothing yet
          framed-mock.tsx         a frame around a piece of the product, labelled Live or Sandbox
          grain-shape.tsx         a soft decorative shape with a fine grain
          icons.tsx               the line icons
          page-toc.tsx            a long page's list of its sections
          panel.tsx               the large section card and its feature chips
          pill.tsx                pill labels and state badges
          progress-bar.tsx        how much of a limit is used
          skeleton.tsx            the loading state
          stat-tile.tsx           one figure with its name
          stepper.tsx             where a person is in a sequence
          tabs.tsx                tabs that work from the keyboard
          toast.tsx               short notices
          tool-card.tsx           one priced tool
          tx-link.tsx             a transaction hash, linked where there is an explorer
        use-flow.ts               what a flow needs from the connected wallet
        wallet-bar.tsx            connect, network and wrong-network state
      content/
        copy.ts                   the idea's wording and text used on more than one page
        fork-sample.json          a sample written by the fork test, shown labelled as not mainnet
      design/
        pairs.ts                  every text and background pair the contrast test checks
        tokens.css                every colour, in a light and a dark theme
      lib/
        config.ts                 the app's settings and their checks
        content-types.ts          the shape of the generated content
        content.ts                the generated content, typed
        contrast.ts               WCAG contrast from the tokens
        csp.ts                    the Content Security Policy
        eip1193.ts                talking to an injected wallet
        errors.ts                 what each failure says, what to do and what happened to the funds
        evidence-stats.ts         the figures the pages count from evidence rows
        faq.ts                    the questions and answers of docs/FAQ.md, one by one
        facilitator.ts            reading a facilitator's health and status
        flows.ts                  plan, confirm and send: deposit, withdraw, refund, authorise, revoke
        format.ts                 amounts, addresses and times
        highlight.ts              the light colouring of a code sample
        history.ts                reading a wallet's events back from the chain, and its CSV
        liquidity.ts              the QUSDC market's depth, read from the chain
        live.ts                   the deposit cap and a call's arguments
        markdown.ts               the Markdown renderer
        network-status.ts         what the header's status light shows
        networks.ts               QIE networks and chain parameters
        own-rows.ts               how many evidence rows are the project's own, and what a page says beside a count of rows
        paid-call.ts              a paid call: the price checks, the review, signing and the receipt
        rate-limit.ts             the rate limiter
        reads.ts                  reading the router and the vault
        resume.ts                 payments kept across a reload
        risk-handler.ts           the risk route's logic and its limits
        rpc-endpoints.ts          QIE's nodes, as the browser reads through them
        service-status-server.ts  the status reader shared by the page and the route
        service-status.ts         reading the services, judging them and the JSON route
        simulation.ts             the simulated walkthrough, from the spec's vectors
        scan-checkpoint.ts        the saved pieces of the scan behind the evidence counts
        summary-handler.ts        the evidence counts
        summary-store.ts          where those pieces are saved: Next's data cache
        theme.ts                  the theme choice
        tool-catalogue.ts         how the example tools are grouped and searched
      styles/
        base.css                  reset, type and focus
        pages.css                 the layouts of the pages, and rendered documents
        site.css                  navigation, footer and the landing page
        ui.css                    the component library: buttons, cards, fields, tables and the rest
      proxy.ts                    sets the Content Security Policy for each request
      status.ts                   the status list, held to the README and the evidence
    test-support/
      render.tsx                  renders components to HTML for the tests
    AGENTS.md                     written by Next.js: points at the framework's bundled documents
    next.config.mjs               Next.js settings and the headers that do not change
    package.json                  package manifest
    tsconfig.json                 TypeScript settings for the app
contracts/
  base/
    Eip712.sol                    domain separator
  interfaces/
    IERC20.sol                    minimal token interface
    ISluiceErrors.sol             error names
  libraries/
    SafeTransfer.sol              token calls that fail loudly
    SignatureLib.sol              signature recovery
  test/
    FeeOnTransferToken.sol        test token that takes a cut
    MockDex.sol                   test tokens, a pool and a router for the quote tool
    MockQUSDC.sol                 test token with 6 decimals
    ReentrantToken.sol            test token that calls back
    RoleToken.sol                 test token with roles, an owner and a burn
    SlotProxy.sol                 test proxy that keeps its logic in the ERC-1967 slots
    TestnetToken.sol              a token with no value that anyone can mint, for rehearsing on the testnet
  AgentVault.sol                  session keys
  PaymentRouter.sol               the ledger
design/
  reference/
    palette-promptiq.png          the reference screenshot; only its colours are used. It is git-ignored, so a clone does not have it
  screenshots/
    slice3/                       screenshots of the pages as they were before the live-first slice, at 390 and 1440 pixels
    slice5/                       screenshots of every page and of the live demo's steps, at 390 and 1440 pixels, in both themes
    sluice-landing.png            the image at the top of the README
  PALETTE.md                      every sampled colour and where it came from, the tokens, and each contrast adjustment
  derive-palette.py               prints each adjusted colour with its contrast before and after
  sample-palette.py               samples the reference screenshot's colours
docs/
  GOING-LIVE.md                   every go-live document and command, and how to run the programs
  LAYOUT.md                       this list
  PRIOR-WORK.md                   the comparison with other work, as checked before building
  TESTING.md                      what the tests and the mutation checks cover
  WEB-APP.md                      the web app's pages, settings and tests
  images/                         the README's pictures
  DEPLOY-FACILITATOR.md           hosting the facilitator: settings, caps, a VPS or Railway, rotation, backups, a checklist
  DEPLOY-TOOL-SERVER.md           hosting the demo tool server: settings, limits, a VPS or Railway, a checklist
  DEPLOY-WEB.md                   the steps to deploy the web app, for the founder to follow
  EVIDENCE.md                     verified transactions
  EXPLORER-VAULT-INVESTIGATION.md what the explorer showed for the vault, every route tried, the two chain registries, and the message for the QIE team
  explorer/
    vault-record.json             the explorer's own answers about the vault, as received
  chain-registry/
    ethereum-lists/
      _data/
        chains/
          eip155-1990.json        the entry for ethereum-lists/chains: prepared, not submitted
    sourcify-chains/
      chain-overrides.entry.json  the entry for sourcifyeth/sourcify-chains: prepared, not submitted
  FAQ.md                          short questions and answers, shown at /docs/faq and on the landing page
  FOUNDER-LOG.md                  a template for the founder to fill in
  GAS.md                          measured gas and cost
  HOSTED-PAID-CALL.md             one paid call through the hosted services: the PowerShell blocks that look, deposit, pay, record and check
  HOSTING-RAILWAY.md              the facilitator and the tool server on Railway: steps, variables, the kill switch drill, rolling back
  HOSTING-VERCEL.md               everything on Vercel: the two services as functions, their databases and variables, the sweeper, then the web app
  LOCAL-MAINNET-RUN.md            a run against mainnet with both programs on your own computer: the commands, the caps, what each step spends
  MAINNET-DRYRUN-LOG.md           the whole mainnet path run on a local fork with throwaway keys: a simulation, with the gas of each step
  MAINNET-GO-LIVE.md              the go-live as a one-page checklist: accounts and offline backups, the order, explorer checks, failure and redeploy, the facts to record
  MAINNET-PREFLIGHT.md            what read-only calls to mainnet returned, QUSDC's roles re-read, and the funding needed
  MAINNET-RUNBOOK.md              the mainnet steps in PowerShell, with a funding plan and the places to stop
  OPERATIONS.md                   running the facilitator and the tool server: checks, alerts, drills, backups, incidents
  OUTREACH.md                     three draft messages, and the facts each must keep true
  PREBUILD-VERIFICATION.md        what was checked before building, with dates
  PRIVACY.md                      a draft privacy notice, for a lawyer to review
  REAL-CLIENT-TEST.md             trying the proxy from Claude Code and Cursor, and what is unverified until then
  REHEARSAL-LOG.md                what the automated rehearsal did on the testnet, step by step
  REHEARSAL.md                    the same steps on the testnet, with a token that has no value
  RISKS.md                        risks and what backs each statement
  SPEC.md                         the Sluice payment scheme for MCP on QIE
  TERMS.md                        draft terms of use, for a lawyer to review
  ui-review/                      screenshots of every route and the footer at 360, 768 and 1280 pixels, in both themes
  TRY-IT-AGENT.md                 ten minutes as the owner of an agent
  TRY-IT-BUILDER.md               ten minutes as a tool builder
  founder-wallets.json            the versioned list of founder wallets the summary leaves out
  spec-vectors.json               test vectors for the spec, from throwaway keys
examples/
  paid-tools/
    api/
      index.js                    the function Vercel calls
    public/
      robots.txt                  asks crawlers to stay away
    src/
      bytecode.ts                 selectors, proxy slots and compiler metadata
      cli.ts                      starts the server over stdio or HTTP
      contractLookup.ts           the contract_lookup tool
      dexQuote.ts                 the dex_quote tool
      host.ts                     the hosted tool server: its settings, limits and HTTP server
      index.ts                    exports
      rpc.ts                      read-only RPC and explorer access
      server.ts                   registers the three tools with prices
      tokenRisk.ts                the token_risk_check tool
      vercel.ts                   the tool server as a serverless function: what its copies share, and when it refuses to start
    Dockerfile                    the hosted tool server as a container image
    README.md                     the three example paid tools
    package.json                  package manifest
    tsconfig.json                 build settings
    vercel.json                   the Vercel project: one function for every path
packages/
  facilitator/
    api/
      index.js                    the function Vercel calls
    public/
      robots.txt                  asks crawlers to stay away
    src/
      caps.ts                     the hard caps, as constants
      cli.ts                      starts the service
      env.ts                      settings from the environment, and when it refuses to start
      index.ts                    exports
      killswitch.ts               the kill switch: an environment flag or a file
      ledger.ts                   what the service records, as one interface, and its file or memory form
      redis-ledger.ts             the same in Redis, for copies that run at once: scripts, the fenced lock and the stored kill switch
      relayer.ts                  the hot key behind the caps
      runtime.ts                  starting the facilitator from its settings and stopping it in order
      server.ts                   the HTTP endpoints
      service.ts                  verify, settle, flush, onboard and relay
      store.ts                    the record of accepted intents
      vercel.ts                   the facilitator as a serverless function: its times, the drain after a payment, when it refuses to start
    Dockerfile                    the facilitator as a container image
    README.md                     the facilitator and its limits
    package.json                  package manifest
    tsconfig.json                 build settings
    vercel.json                   the Vercel project: one function for every path, and a daily drain
  proxy/
    src/
      cli.ts                      starts the proxy
      config.ts                   the config file
      index.ts                    exports
      log.ts                      the local payment log
      policy.ts                   the owner's budget
      proxy.ts                    forward, pay inside the budget, retry
    README.md                     the proxy, its config and the Claude Code and Cursor setup
    package.json                  package manifest
    tsconfig.json                 build settings
  sdk/
    src/
      abi.ts                      the contract interfaces the packages call
      authorize.ts                signing an agent session
      facilitator-client.ts       the facilitator's HTTP client
      http.ts                     hosting an MCP server over HTTP
      index.ts                    exports
      logger.ts                   structured logs with keys, signatures and URLs left out
      names.ts                    .qie names and the resolver
      onboarding.ts               signing the start with no QIE
      ops.ts                      request ids, the metrics token check, route labels and counters
      paid-tool.ts                the paidTool middleware
      protocol.ts                 the intent, its hashing and its checks
      ratelimit.ts                a rate limiter, and which address a request came from
      redis.ts                    Redis over Upstash's REST interface, the fixed key prefixes, and the rate limit copies share
      redis-guard.ts              what a tool server may do with a database it shares: its own keys and scripts, and nothing else
      redis-idempotency.ts        what each payment was used for, shared by copies of a tool server
      rpc.ts                      QIE's public endpoints, and choosing one that answers with the right chain id
      timeout.ts                  time limits for reads from a node
      util.ts                     small shared helpers
      x402.ts                     the x402-over-MCP messages
    README.md                     the SDK
    package.json                  package manifest
    tsconfig.json                 build settings
  wallet-mcp/
    src/
      chain.ts                    read-only access to the chain
      cli.ts                      starts the wallet MCP
      index.ts                    exports
      server.ts                   the five tools
    README.md                     the wallet MCP
    package.json                  package manifest
    tsconfig.json                 build settings
scripts/
  client/
    owner-setup.ts                pnpm client:owner: put QUSDC in the router, authorise and revoke an agent, and take funds out, by signing
    paid-call.ts                  pnpm client:call: one paid call signed with the payer's own key, checked against the offer, and followed to settlement
    smoke-client.ts               pnpm client:smoke: a scripted MCP client making one paid call
  evidence/
    record.ts                     pnpm evidence:record: verify a transaction and write its row
  live/
    balances.ts                   pnpm live:balances: what addresses hold in their wallets and in the router, read-only
    deploy-test-token.ts          pnpm live:test-token: the testnet token, never on mainnet
    deploy.ts                     deploy, for the founder to run
    facts.ts                      pnpm live:facts: QUSDC's roles, supply and burn power, read again and compared with RISKS.md
    funding.ts                    pnpm live:funding: the QIE and QUSDC to fund, and what buying QUSDC from the pool costs
    golive-plan.ts                pnpm live:golive:plan: check the five go-live addresses, print the whole sequence of commands with them filled in
    hostcheck.ts                  pnpm live:hostcheck: GET /health on the hosted services, PASS or FAIL per line, read-only
    new-key.ts                    pnpm live:new-key: make a key, print only its address
    preflight.ts                  pnpm live:preflight: read-only checks and GO or NO-GO
    smoke.ts                      small round trip, for the founder to run
    vaultcheck.ts                 pnpm live:vaultcheck: is the code at the router's vault the compiled AgentVault? Read-only
    verify-contracts.ts           pnpm live:verify: get the router's source verified on the explorer
    wire.ts                       pnpm live:wire: deployment.json into the three settings files, with no key
  rehearsal/
    testnet.ts                    pnpm rehearsal:testnet: the whole rehearsal on the testnet, resumable
  evidence-check.ts               pnpm evidence:check
  evidence-summary.ts             pnpm evidence:summary
  mainnet-dryrun.ts               pnpm mainnet:dryrun: the mainnet scripts in order on a fork, writing the dry-run log
  mutation-check.ts               pnpm mutation:check, and the list of changes
  mutation-live.ts                pnpm mutation:live, and the list of changes
  mutation-web.ts                 pnpm mutation:web, and the list of changes
  spec-vectors.ts                 writes docs/spec-vectors.json
  web-content.ts                  pnpm web:content
  web-e2e.ts                      pnpm web:e2e
  web-shots.ts                    pnpm web:shots
src/
  claims.ts                       the rules the docs tests apply
  dryrun.ts                       what a live script would send, without sending it
  dyn.ts                          a type for contracts looked up by name
  events.ts                       the events an evidence row can name
  evidence.ts                     the evidence checker
  exit.ts                         ending a command by its exit code, never by process.exit while connections close
  funding.ts                      the funding calculator: the pool's maths, the plan, the reads and what it prints
  gas-figures.ts                  the measured gas the funding plan and the checks budget from
  golive-plan.ts                  the go-live plan: the five addresses checked, and the sequence of commands built from them
  hostcheck.ts                    the host check: what a hosted service's /health must say, and the origin check
  gas.ts                          gas report writer and reader
  guard.ts                        approval and spending caps
  live.ts                         what the live scripts do
  mutation.ts                     the mutation check's engine
  preflight.ts                    the pre-flight checks and their verdict
  qusdc-facts.ts                  QUSDC's roles, supply and burn power as read-only calls show them, and the comparison with RISKS.md
  readrpc.ts                      a read-only JSON-RPC client over several endpoints
  recorder.ts                     the evidence recorder: claims, verification and the file
  rehearsal.ts                    the testnet rehearsal's rules: the chain guard, the funding sizes, the state and the steps
  rpc-use.ts                      what the scripts use to choose an endpoint and read through the others
  secret-paths.d.ts               the types of secret-paths.js
  secret-paths.js                 which file names are secret, and walks and copies that skip them before anything is opened
  summary.ts                      the paid-call summary and its filter
  test-token.ts                   deploying the testnet token, refusing mainnet
  units.ts                        QUSDC amounts
  vault-record.ts                 whether the explorer's saved answer shows verified source for the vault
  vaultcheck.ts                   the vault check: the compiled vault's immutables, the expected code, and the report
  verify-contracts.ts             the standard input, the flat file and the explorer's endpoint
  web-content.ts                  builds the content the web app renders
  wire.ts                         deployment.json into settings files for the facilitator, the tool server and the web app
test/
  fork/
    gas.fork.test.ts              measures gas
    live.fork.test.ts             the live library on a fork
    mcp.fork.test.ts              the MCP layer with the real QUSDC
    qusdc.fork.test.ts            the contracts against the real QUSDC
    remote.fork.test.ts           a hosted deployment as separate processes with the real QUSDC
    tools.fork.test.ts            the example tools on the real QUSDC and QIEDEX
    web.fork.test.ts              the web app's reads and flows with the real QUSDC
  helpers/
    fixtures/
      env-echo-server.ts          an MCP server that lists its environment names
    assert.ts                     small assertion helpers
    chaos.ts                      a node and a disk that fail on purpose, and processes to kill
    evidence-template.ts          docs/EVIDENCE.md as it was before any row was recorded, for tests that build on it
    explorer.ts                   a stand-in explorer that answers from the local chain
    fake-redis.ts                 a stand-in Redis that runs the real scripts in a Lua engine, and Upstash's REST interface over it
    fengari.d.ts                  the types of the Lua engine, as far as the stand-in uses it
    fork.ts                       fork helpers
    index.ts                      shared test helpers
    mock-wallet.ts                a mock wallet that signs with throwaway keys
    payments.ts                   builds payments for the tests
    remote-scenario.ts            the scenario the two remote-hosting tests run
    remote.ts                     a whole deployment as separate processes
    secret-guard.d.ts             the types of secret-guard.js
    secret-guard.js               refuses to open a secret file during a test run, in the tests and the Node programs they start
    spawn.ts                      starts the programs for the end-to-end tests
    spec-client.ts                a client written only from the spec
    stack.ts                      the contracts, the chain over HTTP and a facilitator
    web-copy.ts                   the words the web app shows, for the claims scan
  unit/
    e2e/
      client-call.test.ts         what client:call, live:balances and the new checks of client:owner and client:smoke refuse
      client-kit.test.ts          the scripted client through proxy, tool server and facilitator
      end-to-end.test.ts          agent, proxy, paid tools, facilitator and router as separate processes
      local-mainnet-run.test.ts   docs/LOCAL-MAINNET-RUN.md's own commands, run on a local chain
      remote.test.ts              proxy, HTTP tool server and facilitator, each its own process
      try-it.test.ts              the two try-it pages, followed
    examples/
      host.test.ts                the hosted tool server's settings and limits
      tools-ops.test.ts           the tool server's allowed sites, request ids and private metrics
      tools.test.ts               the three example tools on a local chain
    facilitator/
      crash.test.ts               a killed facilitator, recovered from its journal and the chain
      durability.test.ts          the journal, and a stop at each point of a batch's life
      http-onboard.test.ts        HTTP, the start with no QIE, relayed requests
      ledger.test.ts              one set of tests for the memory, file and Redis ledgers
      operations.test.ts          the kill switch, caps, limits, logs, settings and an orderly stop
      serverless-concurrency.test.ts  copies that drain at once: one payment settled once, no nonce twice, with a control
      serverless-handlers.test.ts the two functions' settings and requests, the drain, and what copies share
      shared-database.test.ts     one database for both services: every refusal of the guard, the keys each touches, the refusal to share untold
      unpaid.test.ts              one failed attempt to settle, of each kind: no call answered and left unpaid, with a control
      validity.test.ts            what a payment's lifetime decides, which is why it stays five minutes
      service-ops.test.ts         the facilitator's request ids, logs and private metrics
      service.test.ts             verify, settle, caps and the relayer
    proxy/
      proxy.test.ts               config, budget and paying a paid server
    sdk/
      paid-tool.test.ts           paidTool on a real MCP server
    spec/
      compat.test.ts              a client written from the spec, and the spec held to the code
      vectors.test.ts             the spec's test vectors, recomputed by hand
    wallet-mcp/
      wallet.test.ts              the wallet MCP's tools
    web/
      components.test.ts          what each component shows
      content.test.ts             generated content, Markdown, status and the walkthrough
      design.test.ts              contrast, the tokens and the theme
      flows.test.ts               the wallet flows against a mocked wallet
      honesty.test.ts             claims, secrets and keys
      lib.test.ts                 settings, amounts, the policy and the limiter
      live-logic.test.ts          the live pages' logic with a mocked wallet and services
      live-pages.test.ts          what each live page and view shows in each state
      live-services.test.ts       the live pages against a real tool server, facilitator and chain
      routes.test.ts              the risk check and the evidence counts
      summary-checkpoint.test.ts  the saved scan behind the evidence counts, over millions of blocks
      ui.test.ts                  the interface's figures, status light, health cards, tool filter and code colouring
    AgentVault.test.ts            session keys
    PaymentRouter.test.ts         the router
    docs.test.ts                  README, docs and claims
    evidence.test.ts              the evidence checker
    gitattributes.test.ts         the .gitattributes rule that keeps text files LF
    golive-docs.test.ts           the go-live documents held to the code and the claims rules
    golive-plan.test.ts           the go-live plan: the addresses, the refusals, the chain, and the printed commands checked against the real scripts and guards
    hostcheck.test.ts             the host check: every PASS, WARN and FAIL, the origin check, and a run against a real facilitator and tool server
    hosted-paid-call.test.ts      docs/HOSTED-PAID-CALL.md's blocks held to the code, and run in Windows PowerShell with a stand-in for pnpm
    hosting.test.ts               the Dockerfiles, the entrypoints, and the hosting guides' variables held to what the services read and live:wire writes
    hosting-vercel.test.ts        the Vercel project files, the sweeper's workflow run on a stand-in, and the guide's variables held to the code
    guard.test.ts                 the spend guard and live scripts
    live-tools.test.ts            the pre-flight check, dry run, verification, test token and key maker
    live.test.ts                  the live library on a local chain
    mainnet-guards.test.ts        the deploy's guards, the scripts' refusals, QIE's endpoints, exits by signature and fork evidence
    mainnet-tools.test.ts         QUSDC's facts, the funding calculator, the wiring and the fork rows, with a pretend chain
    vaultcheck.test.ts            the vault check: the compiled slots, a vault on the local chain changed in each kind of place, the command, and the claim that the vault is verified
    mutation.test.ts              the mutation check's engine and list
    ops.test.ts                   request ids, the metrics token, route labels and counters
    properties.test.ts            random sequences and the fee
    recorder.test.ts              the evidence recorder against a local chain
    rehearsal.test.ts             the rehearsal's guard, funding, state and steps, with a pretend chain
    rpc-select.test.ts            choosing an endpoint with mocked nodes, the failover provider and the cap on one transaction
    secret-guard.test.ts          no test opens a secret file: the names, the walks, the guard and the code held to them
    summary.test.ts               the paid-call summary and its filter
    surface.test.ts               what the contracts expose and lack
```
