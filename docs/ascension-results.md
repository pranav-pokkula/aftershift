# Experiments and fault report · December 24, 2026

Historical Ascension experiment. See the [Endgame policy study](../evaluation/policy/results.md) for the submission release's primary comparison.

[Pre-run protocol](../evaluation/ascension/protocol.md) · [Source inventory](../evaluation/ascension/inputs.json) · [Expected results](../evaluation/ascension/oracle.json) · [Scoring code](../scripts/asc-eval.ts) · [Raw outcomes](../public/evaluation/ascension.json) · [Computed summary](../public/evaluation/asc-summary.json)

## First pass

Inputs and protocol were committed at 9cc47fd. The first oracle serialized the auth field into the expected answer column and the mapping into event. Type checking caught it before inference. Commit 7d75ed3 froze the corrected labels, hashes and runner. The AI-assisted development process had access to all tasks while developing rules. The frozen protocol's description of paraphrases refers to the scenario text. No independently human-authored case set was established. This is a first-run controlled test on new cases with potential author leakage. It is weaker than independently held-out confirmation.

Eight provider documents are distinct, including four related Places guides, plus two synthetic notices. Each task pairs a short paraphrase with synthetic fields, one contract, a graph and a local HTTP-shaped fixture. No claim of eight live migrations. The development ticket case is excluded. The oracle drives both scoring and simulated behavior. The planner sees only the brief and, on an eligible failed proposal, a bounded observation. Ground truth is absent from model prompts. No external repository code runs.

| Arm | Decisions /10 | Event /10 | Correct feasible /7 | Unnecessary stops /7 | Executed and restored | Calls | Tokens | Elapsed ms |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| A catalog rules |10|10|7|0|0|0|0|6|
| B Qwen alone |4|3|1|6|0|10|2430|10040|
| C rules + rehearsal |10|10|7|0|7|0|0|3|
| D generic Qwen + rehearsal |4|3|1|6|1|10|2430|7739|
| E grounded compiler + Qwen |10|10|7|0|7|10|2430|7695|
| F E without repair |10|10|7|0|7|10|2430|7583|

A and B only recommend. Their results are checked offline. C through F get the same approval harness. F keeps validation and removes revision. Event in E/F comes from corroborating rules. E uses a proposal when its event agrees and policy permits it, otherwise it takes the rules result. In D, abstentions do not trigger tools. All arms have seven feasible and three blocked cases. No incorrect positive recommendations, unsafe executions or approval bypasses observed. All accepted mappings passed the scalar and retry checks. C/E/F installed, checked and restored seven of seven in-memory configurations each, D one of one. This is distinct from a file change.

Shared inventory tracing had 19 true positives, zero extras and zero misses, hence precision, recall and F1 of 1.00. Critical recall was 10/10. This measures known graph propagation. [Earlier public SDK discovery](../public/evaluation/public-inventory.json) covers only four inventories. A 95% Wilson interval for 10/10 is 72.2–100%, for 4/10 it is 16.8–68.7%. Related tasks undermine independence. These intervals illustrate sampling limits, not deployment forecasts.

Same-seed repeat decisions changed on 0/10 tasks in each model arm. Latencies for B/D/E/F were 7549/7597/8066/7804 ms on repeat. Total Qwen comparison consumption was 80 calls and 19,440 tokens. Local caching and fixed order affect timings. No feasible first proposal failed, so comparative repair effectiveness is undefined. The development migration separately repaired one failed reader in one revision. Static rules hit the ceiling. Neither model lift nor lower operational effort is established.

## Follow-up on the same inputs

The generic model refused nine initial proposals. A [mandatory tool control](../public/evaluation/asc-tools.json) required at least one attempt and allowed one revision. It used 19 calls and 4,388 tokens, matched 4/10 and repaired 0/6 initially failed feasible cases. Rejected attempts stayed inside rehearsal. A [stronger generic Flash-Lite control](../public/evaluation/asc-hosted.json) matched 10/10 decisions, interpreted 7/10 events correctly, and restored all seven feasible configurations. It tried the privacy case and failed safely. The first record in that file is a separate ticket repair proposal. Combined hosted lab usage including this proposal was 12 responses, 3,017 tokens and 41,561 ms of reported request latency, excluding pacing. The [public live Autopilot check](../public/evaluation/asc-live.json) used two more hosted responses and 575 tokens. All used existing confirmed free-tier settings. No billing change or incremental charge was requested. Invoices, electricity and developer time were not measured.

```sh
shasum -a 256 -c evaluation/ascension/SHA256SUMS
node scripts/asc-summary.mjs
mkdir -p .private
AFTERSHIFT_LOCAL_MODEL=true node --import tsx scripts/asc-eval.ts .private/new-run.json
AFTERSHIFT_LOCAL_MODEL=true node --import tsx scripts/asc-tools.ts .private/new-tools.json
```

Use the [loopback setup](evaluation.md). The optional [hosted follow-up](../scripts/asc-hosted.ts) requires the owner's free-tier configuration and a separate migrated local DB. It uses the existing lab lane, at most 21 logical calls, a single transient retry per call and 10.5-second pacing. Never run it against a paid project. The original [38/44](../public/evaluation/five-arm.json) and [44/44](../public/evaluation/five-arm-retest.json) remain unchanged. The latter is a regression retest.

## Safety and reliability evidence

- [Mutation script](../scripts/asc-mutate.mjs) runs a clean baseline then changes one line per isolated copy. [All 12 defects detected](../public/evaluation/asc-mutations.json). The checks covered stale version and seal bypass, failed compensation, ignored final verification, shared quota and budget removal, unauthorized auth, failed candidate acceptance, lost retry, skipped independent checks, altered evidence and omitted rollback. The harness rejects a missing fixture or failed compilation as a valid kill. A missing hosted fixture initially stopped it. Including the new recording produced the same 12 detections.
- [Compiler tests](../tests/compiler.test.ts) include untrusted instructions, forbidden fields, contradictory sources, exhaustion, partial write, verifier throw, transient storage faults, 128 generated graphs and 128 exhaustive capacity comparisons. Zero cost or feasibility mismatches on that generated population. The graph generator exposed an ambiguous orphan capability before the fix. Final graph checks use explicit applications. They are regression evidence.
- [Browser checks](../tests/browser/compiler.spec.ts) include foreign sessions, a forged seal, stale approval, duplicate opens and simultaneous duplicate approvals, keyboard activation, transcript download and 375/1440 px layouts. The retry test returns 503 then 429 and resumes on explicit action. [Lease test](../tests/worker.test.ts) reconstructs the persisted state of an interrupted worker and expires its claim. Two successors finish once at approval. This is fault injection, not an OS process-kill experiment. [Quota tests](../tests/quota.test.ts) exercise the database ledger. [Autopilot tests](../tests/browser/autopilot.spec.ts) include browser closure and failed final verification.
- The first local suite passed 15/15. A later suite reached the 40-session hourly limit in its last test (15/16, HTTP 429). The production build passed 16/16 on a fresh isolated local database in 12.6 s. Full local database tests including the lease test passed 30/30. The reference suite remained 107/107. No production schema change was needed.
- [Controlled first and warm loads](../public/evaluation/asc-starts.json) were 373/110, 285/120 and 275/110 ms across three Next.js process starts on one local database. [Public sessions](../public/evaluation/asc-public.json) used five fresh cookie jars across 375–1440 px. All 40 workspace requests succeeded. Navigation to first action ranged from 432 to 1,618 ms, median 523 ms. The browser harness includes screenshot time after readiness. Server cold status is unknown. No SLA follows from this sample.
- The historical 503 remains unattributed. The production warning about TLS aliases alone cannot diagnose it. The pool now specifies verify-full for the previously equivalent modes and handles idle errors. Timeouts bound connection, statement and lock waits. A single retry with jitter covers transient storage reads and idempotent opens only. A fresh private opening nonce and advisory lock coalesce duplicate sessions. The browser retries an initial 503 once. Structured server codes exclude SQL and credentials. A persistent unknown error, regional outage or quota denial still requires recovery. The 24-hour session lifetime and existing hosted quotas remain in force.

### Independent reproduction of release checks

With the local database running, execute `node --env-file=.env.local --import tsx --test tests/*.test.ts`. A bare npm test omits database-only cases if DATABASE_URL is unset. Run `npm run verify` followed by `npm run start -- --hostname 127.0.0.1 --port 3111` and in another terminal `TEST_URL=http://127.0.0.1:3111 npm run e2e`. Each new browser session uses the existing hourly allowance. Run against a dedicated local database. Never clear live quotas.

[Computed contrast](../public/evaluation/asc-contrast.json) across four states and two widths ranged down to 8.02:1 over 364 repeated text observations. No horizontal overflow. This test samples computed colors and the nearest solid background. It excludes image pixels, antialiasing and assistive technology behavior. Reproduce with `node scripts/asc-contrast.mjs` while port 3111 is running. The [fresh start script](../scripts/asc-starts.mjs) requires a loopback DATABASE_URL and launches three local builds on ports 3132–3134. Its hosted option is off by default. Use [the session harness](../scripts/asc-health.mjs) with a test base URL and an unused output directory. Automated timing is not human comprehension evidence.
