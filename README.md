# AFTERSHIFT

**All four tests pass. A refunded order still earns points. Which test is missing?**

[Try the refund case](https://aftershift-nine.vercel.app/) · [Inspect the paired study](https://aftershift-nine.vercel.app/#study) · [Use your own policy](docs/endgame.md) · [Review the release](docs/review.md)

AFTERSHIFT finds tests that distinguish plausible rules before a software change. Gemini reads a policy. A solver uses its guess to choose a question. A separate reference answers it. Only observed answers eliminate candidates. An operator can approve a unique, verified rule in a PostgreSQL sandbox and undo it after reload.

![Refunded order earning 80 points despite passing all existing tests](docs/rewards.jpg)

Try **Find missing tests**, then **Limit to one check**. Even a correct suggestion cannot unlock approval while competing rules still fit. Finish testing, export regression tests and check the goodwill exception after approval.

**Does AI help?** Across [18 supported synthetic policies](evaluation/policy/results.md), Gemini-guided search used 107 additional answers, against 179 for balanced search and 173 for text matching. A repeat needed 95. All methods eventually recovered all 18. The measured improvement is fewer questions. This assumes reliable answers and a bounded six-flag policy.

[Ten signed-out production sessions](docs/endgame.md) completed the workflow. Nine first requests used live Gemini and one used labeled balanced search at the shared minute limit. Cached suggestions are marked. The [offline replay](scripts/verify-policy-runs.ts) checks downloaded evidence and regression tests.

## Creator and Development Methodology

**Pranav Pokkula** is the creator, project lead and sole human participant in this solo Zyrelyx Global AI Hackathon entry. A computer science student maintaining multiple software projects, he initiated AFTERSHIFT, set its vision and requirements, and directed collaborative brainstorming. He challenged design decisions, set competition objectives, requested comparative experiments and stronger verification, reviewed development progress and decided which improvements to pursue and what to release.

ChatGPT and Codex contributed as AI development assistants across brainstorming, architecture, implementation, automated testing, research, documentation and media production. Separate AI agents authored synthetic cases and expected labels for the policy and response-adapter studies. Automated checks produced the reported verification evidence. In the running application, Gemini can propose a rule and the solver can select questions and check the answers. Applying a change requires explicit sandbox approval. [Development and third-party credits](docs/notices.md)

## Earlier payment study

**Paid $42. Receipt says $80. The API returned 200 OK.**

[Try the live repair](https://aftershift-nine.vercel.app/payment) · [Inspect every model trial](https://aftershift-nine.vercel.app/payment#study) · [Run your own contract](docs/repair.md) · [Release checks](docs/first-release.md)

One checkout reader feeds a receipt and a rewards app. When partial payments arrive, both trust the wrong field. Ask Gemini for a fix. AFTERSHIFT tests the proposal, rules out alternatives and checks three more purchases before you can switch the sandbox reader. Remove the partial tests and see why approval disappears even when every remaining test passes.

![Signed-out checkout with incorrect receipt and reward](docs/payment.jpg)

Live Gemini sees the fixed demo schema and notice. The displayed fallback runs deterministic search. No money moves. Approval changes a session in PostgreSQL, and rollback exposes the original bug again. Try synthetic data privately in the browser or use the [CLI](docs/repair.md) in a test pipeline.

[Ten public walkthroughs on the previous build](docs/first-release.md) exposed a useful failure. Gemini answered every time and picked the wrong amount every time. The partial payment test rejected it in every session. The solver repaired all ten before approval.

In a [frozen study](evaluation/semantic/results.md), the first model proposal matched 13/13 feasible contracts versus 9/13 for a lexical matcher. A repeat fell to 10/13 after three request errors. Both verified systems recovered all 13 and withheld three unsupported changes. The first comparison was inconclusive statistically (paired p = 0.125). The separate payment demo is outside the study.

## Try a historical model retirement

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

## Historical portfolio evidence

The reference suite passed **107 of 107 labeled cases**. Across the impact fixtures, there were 36 true positives, zero false positives and zero false negatives. Five reference adapter runs produced two passes and three expected failures. These measurements describe the published synthetic cases. The Evaluation Lab runs the suite on demand. [Raw case outcomes and traversal timings](public/evaluation/results.json)

In a separately frozen **16-case confirmation**, static rules matched 14 decisions, local Qwen alone matched 6, and full Autopilot matched 16. Removing behavioral rehearsal yielded 9. Seven cases had a feasible replacement. All seven were approved by the test harness, reverified, and rolled back. The bounded classifier’s provider and event were corroborated in 13/16 cases. This synthetic evaluation uses a single contract and labels created within the AI-assisted project. The initial 24-case run missed two retirement paraphrases. The release fixed the source rules before the confirmation experiment. [Methods, tradeoffs and raw evidence](docs/experiments.md) · [Related work](docs/related-work.md)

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

See the [development and third-party credits](docs/notices.md) and the [Endgame release checks](docs/endgame.md).
