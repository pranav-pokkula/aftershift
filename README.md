# AFTERSHIFT

**When an API changes, which apps break and which repair can you trust?**

AFTERSHIFT traces shared dependencies, rehearses a bounded repair, and asks for approval before changing an isolated application. Open the [Continuity Command Center](https://aftershift-nine.vercel.app/workspace?start=compiler) without an account. Two student projects lose their shared ticket router. The first replacement returns HTTP 200 and both apps still fail. Inspect the rejected reader, the Gemini proposal and the four application checks. Approve the sandbox change, probe a ticket, restore and download the certificate.

![Rehearsal in the signed-out Command Center](docs/command.jpg)

The incident reproduces a historical OpenAI retirement. Chat migration is a lab choice. The hosted demo reruns application code against recorded Qwen HTTP responses and a recorded Gemini proposal. The [local experiment](scripts/ticket-http.ts) actually changes a temporary reader configuration, calls both llama.cpp interfaces and restores it. No customer traffic moves. The old reader still fails until the simulated outage ends.

[Compiler specification and reproduction](docs/compiler.md) · [Evaluation and fault tests](docs/ascension-results.md) · [Architecture](docs/architecture.md) · [Competition review](docs/ascension.md) · [Owner checks](docs/review.md)

In the first ten tasks, catalog rules, rehearsed rules and the compiler each matched 10 decisions. Local Qwen alone and with optional tools each matched four. A later Gemini tool run matched ten. We found no model accuracy lift. The cases share a controlled mapping interface and four related source pages. See [raw observations](public/evaluation/ascension.json).

## Explore the portfolio workspace

[Run the original synthetic demo](https://aftershift-nine.vercel.app/workspace?start=demo) · [Inspect a public repository](https://aftershift-nine.vercel.app/workspace?start=customer) · [Previous film sources](media/README.md)

Choose **Run Autopilot** in the seeded workspace. Aster Route v1 is retiring. Follow two dependency paths, inspect Meridian’s failed routing assertion and see Relay pass. Select **Approve workspace change** to redirect the isolated graph and repeat the contract. Download the Continuity Receipt, reload, then roll back. The quota scenario and fault controls in Changes demonstrate blocked outcomes.

A customer workspace accepts a public GitHub repository or versioned manifest, dependency confirmation, pasted or uploaded notices, billing records, canonical CSV and a bounded subset of AWS CUR. Costs, usage and credits are calculated separately per currency. [Formats and examples](docs/inputs.md)

## Architecture

```mermaid
flowchart LR
  S[Source and evidence] --> I[Change Interpreter]
  I --> G[Dependency graph]
  G --> P[Recovery Planner]
  P --> C[Hard constraints]
  C --> R[Executable behavioral contract]
  R -->|failed assertion| P
  R -->|passed| A[Version-bound approval]
  A --> V[Apply graph change and reverify]
  V --> DB[(PostgreSQL checkpoint and receipt)]
```

Next.js App Router, strict TypeScript, Zod and PostgreSQL form a modular monolith. The interpreter and planner support bounded structured model requests. The synthetic Autopilot action revalidates recorded Qwen outputs against the exact input and uses separately labeled deterministic fallback when a model claim fails grounding. Simulated adapters execute on every investigation. The manual controls also support deterministic execution, live loopback Qwen and a configurable hosted Gemini adapter. Gemini 3.5 Flash-Lite serves routine work, with measured live interpreter and planner results. Gemini 3.8 Flash also served both roles on synthetic inputs. The live reference application switched between Gemini and Qwen under the same independent assertions. Actual adapter responses determine assertion results. PostgreSQL transactions, operation IDs and version-bound approval prevent stale or duplicate commits. [Engineering and security model](docs/architecture.md)

## Earlier validation

On 44 frozen operating conditions, rules with executable rehearsal and full Autopilot each matched 38 decisions. Static rules matched 34 and standalone Qwen matched 23. A separately labeled source-rule repair raised both rehearsal arms to 44/44 on the same cases. In the real-provider reference app Gemini passed six checks and Qwen passed five. The browser-close test proves the database-backed investigation reaches the approval gate independently. [Methods, five-arm results, scalability and limitations](docs/engineering-validation.md)

Choose **Run with live Gemini** on Overview for a synthetic hosted run. **Changes** contains Change Radar, the What If simulator and concurrent disruption controls. **Rehearsals** contains Contract Studio. The **Evaluation lab** exposes individual five-arm decisions and the actual model migration responses.

## Executed evidence

The reference suite passed **107 of 107 labeled cases**. Across the impact fixtures, there were 36 true positives, zero false positives and zero false negatives. Five reference adapter runs produced two passes and three expected failures. These measurements describe the published synthetic cases. The Evaluation Lab runs the suite on demand. [Raw case outcomes and traversal timings](public/evaluation/results.json)

In a separately frozen **16-case confirmation**, static rules matched 14 decisions, local Qwen alone matched 6, and full Autopilot matched 16. Removing behavioral rehearsal yielded 9. Seven cases had a feasible replacement. All seven were approved by the test harness, reverified, and rolled back. The bounded classifier’s provider and event were corroborated in 13/16 cases. This synthetic evaluation uses a single contract and team-authored labels. The initial 24-case run missed two retirement paraphrases. The release fixed the source rules before the confirmation experiment. [Methods, tradeoffs and raw evidence](docs/experiments.md) · [Related work](docs/related-work.md)

The regression suite covers failed, stale and repeated approval, rollback, structured import, billing uncertainty and an isolated GitHub API fixture. Playwright additionally exercises a live public repository, separate cookie jars, concurrent duplicate requests, mobile navigation and the full judge flow.

## Run locally

Use Node 22.20 or newer in the 22.x series, npm and PostgreSQL command-line tools on PATH. The helper starts a separate database cluster inside the ignored .private directory on a private Unix socket. For an existing dedicated database, set DATABASE_URL and skip db:local.

```sh
npm ci
npm run db:local
npm run migrate
npm run dev
```

Open localhost:3000. To reproduce the release checks, run the following in another terminal.

```sh
npm run verify
npx playwright install chromium
npm run e2e
node scripts/secret-scan.mjs
```

The browser suite uses port 3100 or TEST_URL. Public repository discovery needs outbound access to GitHub. Gemini requires an explicitly confirmed free-tier configuration. Sample environment variables contain placeholders. [Deployment and model setup](docs/deployment.md)

## Scope and credits

Workspace rehearsals use four fictional adapters and enforce routing.v1. Contract Studio adds versioned classification, extraction and HTTP requirements. Anonymous sessions expire after 24 hours. Approvals and rollback affect the isolated graph or ticket reader. Real model behavior is measured separately in the reference application. Repository discovery samples a bounded file allowlist. Change Radar samples three official SDK release feeds and the Gemini API changelog and deprecation schedule. Private repository OAuth and fleet-wide continuous monitoring remain outside the current scope.

Codex assisted with brainstorming, architecture, implementation, tests, documentation and presentation. The owner supplied the product brief and authorized the release. Human final review and submission are owner actions. [Third-party credits](docs/notices.md)
