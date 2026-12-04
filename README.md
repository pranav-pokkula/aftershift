# AFTERSHIFT

**Change is inevitable. Failure doesn't have to be.**

AFTERSHIFT traces a vendor change through a software portfolio and runs a proposed replacement against the application's behavioral contract. The judge workspace uses a fictional studio, real graph traversal, executable provider simulators and an isolated PostgreSQL session.

[Explore the live demo](https://aftershift-nine.vercel.app/workspace?start=demo) · [Create a workspace](https://aftershift-nine.vercel.app/workspace?start=customer) · [Owner verification guide](docs/review.md) · [Editable demo film](media/README.md)

![Ternworks software portfolio and dependency atlas](media/gallery/atlas.jpg)

## Try one disruption

Open **Changes**, interpret the model retirement notice and generate recovery plans. Bloom fails the hard constraints. Meridian is inexpensive and declares structured output, but its nested response fails the routing contract. Rehearse Relay with and without a malformed response. A passing run enables approval of an isolated graph change. Inspect the receipt, reload the page, then roll back. The quota scenario also lets you change the budget and observe abstention.

A customer workspace accepts a public GitHub repository or versioned manifest, dependency confirmation, pasted or uploaded notices, billing records, canonical CSV and a bounded subset of AWS CUR. Costs, usage and credits are calculated separately per currency. [Formats and examples](docs/inputs.md)

## Architecture

```mermaid
flowchart LR
  S[Source and evidence] --> I[Change Interpreter]
  I --> G[Dependency graph]
  G --> P[Recovery Planner]
  P --> C[Hard constraints]
  C --> R[Executable behavioral contract]
  R --> A[Version-bound approval]
  A --> DB[(PostgreSQL checkpoint and receipt)]
```

Next.js App Router, strict TypeScript, Zod and PostgreSQL form a modular monolith. The interpreter and planner support bounded structured model requests. The default judge flow uses deterministic interpretation and planning. A separate mode revalidates recorded Qwen model responses against the exact scenario input. Local inference and an optional server-side Gemini adapter support live execution. Actual adapter responses determine assertion results. PostgreSQL transactions, operation IDs and version-bound approval prevent stale or duplicate commits. [Engineering and security model](docs/architecture.md)

## Executed evidence

The reference suite passed **107 of 107 labeled cases**. Across the impact fixtures, there were 36 true positives, zero false positives and zero false negatives. Five reference adapter runs produced two passes and three expected failures. These measurements describe the published synthetic cases. The Evaluation Lab runs the suite on demand. [Raw case outcomes and traversal timings](public/evaluation/results.json)

In a three-scenario local Qwen comparison, both baseline methods agreed with 0/3 reference labels. The guarded pipeline agreed with 1/3 and abstained on two feasible changes after rejecting unsupported facts. [Model results and reproduction](docs/evaluation.md)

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

One routing contract and four fictional candidate adapters are supported. Anonymous sessions expire after 24 hours. Approvals and rollback affect AFTERSHIFT's own rehearsal state. Production provider behavior needs separate validation. Repository discovery samples a bounded file allowlist. Private repository OAuth and continuous monitoring are deferred.

Codex assisted with brainstorming, architecture, implementation, tests, documentation and presentation. The owner supplied the product brief and authorized the release. Human final review and submission are owner actions. [Third-party credits](docs/notices.md)
