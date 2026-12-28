# Engineering validation · December 2026

Historical portfolio experiments. See [Endgame](endgame.md) for the latest release verification.

## What improved the recovery decision?

All five methods received the change, graph, budget, catalog, contract requirements and cost units. The conventional model had one standalone recommendation opportunity. A and B could recommend. C and E could observe behavioral failures and select another candidate using the same transition engine. D took E’s first eligible nomination before the first behavioral observation. A used explicit static response shape metadata. Fault injection was hidden from all methods until execution. Both executing arms received simulated human approval only after the independent contract passed, then repeated verification and rollback. E retained its production fallback behavior. The standalone model's invalid JSON counted as an incorrect decision.

| Correct recommendations or warranted abstentions | Static rules | Qwen alone | Rules + rehearsal | AI without rehearsal | Full |
| --- | ---: | ---: | ---: | ---: | ---: |
| Earlier frozen confirmation, 16 cases | 14 | 6 | 16 | 9 | 16 |
| New development, 16 operating conditions | 12 | 8 | 16 | 10 | 16 |
| New frozen confirmation, 44 operating conditions | 34 | 23 | 38 | 32 | 38 |
| Same confirmation after source-rule repairs | 36 | 23 | 44 | 32 | 44 |

The 60 additional observations cross 15 source notices with four operating conditions. Development and confirmation use different notices. The 44 confirmation rows represent 11 distinct notices, 12 feasible decisions and 32 warranted abstentions. The labels were authored before scoring and committed at e72e16e. Both the labels and code came from the same AI-assisted project, with no independent labeling team. These are paired observations within a synthetic portfolio. The operating conditions for a given notice are correlated.

On frozen confirmation, full Autopilot recovered 6/12 feasible cases, executed zero incorrect changes and restored all six graphs. Rules plus rehearsal did the same. Qwen alone proposed 11 incorrect non-null choices, static rules proposed four, and removing rehearsal yielded six. Unsupported recommendations in those arms were never executed. Full Autopilot returned all five expected extraction fields on 36/44 cases. Raw Qwen classified both provider and event correctly on 24/44. In four operating conditions it recognized the nested-field change missed by rules. Those four shared one notice. The system withheld approval for the unsupported interpretation.

Two missed phrasings concerned a permanent HTTP 410 and moving a top-level field under another field. We added narrow source checks and repeated the entire five-arm run on the same labels. The two rehearsal arms then recovered 12/12 feasible cases and each restored 12/12 graphs. This is a regression result on seen cases. The first frozen run remains the estimate of transfer to unfamiliar phrasing. No accuracy gain from adding the model to rules plus rehearsal was established. The post-fix deterministic control also reached decisions faster.

Each output file includes timings, token usage, recommendations, returned claims, grounding outcomes and failed assertions. The summary reports all five arms, false recommendations, unnecessary abstentions, completed changes and restoration counts. Timing for local AI excludes browser, database and public network. D shares the live planning prefix with E, so charging E’s full inference usage to both arms would double count. [Summary](../public/evaluation/comparison-summary.json) · [Original observations](../public/evaluation/five-arm.json) · [Post-fix observations](../public/evaluation/five-arm-retest.json) · [Labels](../evaluation/operating-conditions.json)

## Real providers and provenance

Google accepted the server credential on model discovery. A listed older Flash-Lite generation endpoint returned 404. Gemini 3.8 Flash then returned schema-valid responses for both the interpreter and planner. The two requests took 2,484 and 4,290 ms and reported 350 and 686 tokens including thinking. The owner verified Free Tier in AI Studio. The project dashboard reports 15 RPM, 250,000 TPM and 500 RPD for Flash-Lite and 5 RPM, 250,000 TPM and 20 RPD each for Flash and Hydrogen. Historical peaks do not report remaining quota. Google model discovery independently returned all three identifiers with generateContent support. An earlier Flash-Lite 2.5 endpoint returned 404. Flash-Lite 3.5 served the same interpreter and planner checks in 656 ms and 799 ms.

Routine and bulk requests use `gemini-3.5-flash-lite`. Conflicting evidence can route to `gemini-3.8-flash`. Multiple simultaneous grounds for review can route to `gemini-4-hydrogen`. The source validators still decide whether the workflow can proceed. Each role has at most one retry, for transient 502–504 responses. A 429 records a persistent cooldown and falls back without escalating to another model. At the time of this experiment each workspace had four reserved attempts ([current accounting](endgame.md)) and at most two hosted roles run concurrently. Global lane budgets below are per model. They are enforced transactionally before each outbound attempt. The lab and production share a provider project but have distinct allocations whose totals fit within the dashboard limits.

| Lane | Flash-Lite RPM / TPM / RPD | Each stronger model RPM / TPM / RPD |
| --- | --- | --- |
| Judge | 4 / 64,000 / 160 | 2 / 32,000 / 6 |
| Customer | 2 / 32,000 / 70 | 1 / 16,000 / 2 |
| Local experiment | 7 / 112,000 / 180 | 1 / 16,000 / 3 |

PostgreSQL records each reserved attempt for a rolling 24 hours. A per-model/lane advisory lock serializes admission. The last 60 seconds govern request and token throughput. The token reservation uses serialized UTF-8 input bytes plus 2,200 for protocol overhead and bounded output. Requests above 16,000 estimated tokens fall back. The service records actual provider-reported usage separately. External consumption with the same key can still exhaust quota. No billing was enabled. [Flash-Lite role evidence](../public/evaluation/flash-lite-roles.json) · [Role evidence](../public/evaluation/gemini-roles.json) · [Google pricing](https://ai.google.dev/gemini-api/docs/pricing) · [Account-specific limits](https://ai.google.dev/gemini-api/docs/rate-limits)

The reference application atomically switched a local configuration file from Qwen to Gemini. Its assertions and examples were defined separately from either adapter. Both saw the same inputs and schema. Five requests per backend reached a real model endpoint. The sixth case exercised local empty-input handling. Gemini passed all six checks. Qwen passed five and misclassified an expired sign-in code. The application restored its original configuration and a fresh request exercised Qwen successfully. This experiment did not redirect a customer application. The judge recovery catalog still uses four fictional providers. [Responses, token usage, assertion results and rollback](../public/evaluation/provider-migration.json) · [Contract definitions](../lib/contracts.ts)

## Portfolio, discovery and scale

Four pinned public repositories yielded four expected SDK identities, four true positives, zero false positives and zero false negatives. All four designated critical SDK dependencies were found. Precision, recall and F1 were 1.00 in this narrow sample. A direct-HTTP OpenAI sample correctly yielded no recognized SDK. Business criticality was designated for this experiment. Signature discovery cannot identify every actual provider or prove an active paid account. [Pinned inventory](../evaluation/public-inventory.json) · [Observed files and commits](../public/evaluation/public-inventory.json)

Traversal materializes one shortest path per reachable node. Across 31 warm repeats at 1,024 nodes, median traversal took 9.54 ms for a chain, 0.12 ms for a star and 0.25 ms for a layered graph. Long paths cost more to materialize. Interactive imports cap graphs at 200 nodes and 600 edges. A separate local PostgreSQL benchmark ran seven complete deterministic investigations in batches of one, two and four. Each reached approval, none applied a change, and cross-session reads for concurrent participants were denied. These tests measure local bounded concurrency, not production capacity. [Graph shapes](../public/evaluation/graph-shapes.json) · [Workflow durations](../public/evaluation/workflow-load.json)

## Reproduce

Use the pinned Qwen runtime described in the evaluation guide. Start the local database and run the commands below from the project root. The provider experiment sends synthetic examples and requires a confirmed free Gemini project. The public inventory reads specific public GitHub commits. The other measurements use local compute.

```sh
AFTERSHIFT_LOCAL_MODEL=true node --import tsx scripts/compare.ts --extended --retest
node scripts/report-comparison.mjs
AFTERSHIFT_LOCAL_MODEL=true node --env-file=.env.local --import tsx scripts/provider-migration.ts
node --import tsx scripts/public-inventory.ts
node --import tsx scripts/graph-benchmark.ts
node --env-file=.env.local --import tsx scripts/workflow-load.ts
npm run verify
npm run e2e
```

## Practical boundaries

Contract Studio supports version 1 of classification, extraction and HTTP response expectations. Workspace simulations always enforce routing.v1 as a minimum and may add stricter requirements. The live reference app exercises all three families. A concurrent candidate retirement is handled during planning, verification and approval. Two disruptions that would both require rewriting active dependencies block for separate review. What If previews demand, budget, quota, format, latency and multiple provider outages. Applying assumptions affects only the current workspace.

Change Radar reads up to three stable releases from each of three official SDK repositories, three Gemini API announcements and five upcoming model lifecycle entries. It preserves earliest-possible shutdown dates separately from publication timestamps, records provenance, and matches exact portfolio provider identities. The user authorizes each investigation. Daily maintenance refreshes the shared release cache and can recover two stranded investigations. The office of record for an individual investigation is its PostgreSQL checkpoint. A platform interruption can delay resumption until manual retry, reopening, or maintenance before expiry. There is no guarantee that a daily recovery sweep will process all work before a 24-hour workspace expires.

No independent usability study, broad real-world incident corpus, production load test or third-party enterprise migration was performed. Browser and accessibility checks measure the tested journeys, widths and rules only.

## Routine model comparison

Flash-Lite ran on one preselected operating condition for each of the 15 distinct notices, cycling through the four conditions in file order. These were previously seen notices evaluated after the source-rule repair. Static rules matched 11/15 decisions, standalone Flash-Lite 8/15, rules plus rehearsal 15/15, AI without rehearsal 10/15 and full Autopilot 15/15. Four cases had a feasible migration. Both rehearsal arms applied and restored all four.

All 22 workflow inference responses used live hosted Flash-Lite. Source checks rejected three classifications and used independently extracted facts. The standalone arm used 12,384 reported tokens and the full workflow used 5,211. Baseline calls and full investigations in this batch can include time waiting for local rate admission. On a targeted conditional notice with conflicting deadlines, Flash exceeded the 13-second deadline. Hydrogen responded in 5.22 seconds and the source ambiguity still blocked approval. [Hosted five-arm observations](../public/evaluation/flash-lite-comparison.json) · [Targeted difficult case](../public/evaluation/model-review.json)

A second reference run sent requests through an actual loopback HTTP application and checked its returned status and JSON. The selected routine model, Flash-Lite, passed 6/6, Qwen passed 5/6, and restoring Qwen passed the fresh request. The original 3.8 Flash report remains available. [Flash-Lite HTTP reference migration](../public/evaluation/provider-migration-lite.json)
