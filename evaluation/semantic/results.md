# Which part of API recovery benefits from a model?

Historical December 24 payment-release study. The [Endgame policy comparison](../policy/results.md) is a separate experiment.

**First proposals improved on the primary set. Final recovery tied.** On 13 feasible synthetic contracts, Gemini Flash-Lite proposed four correct adapters the lexical matcher missed. The reverse never occurred in the primary run. The exact two-sided paired sign test gives p = 0.125. In the repeat, three request errors cut the advantage to one case. These observations justify testing a model as a proposer. Small samples, selection effects and service errors leave the general benefit uncertain.

[Inspect each recorded decision interactively](https://aftershift-nine.vercel.app/payment#study) · [Protocol](protocol.md) · [Authoring notes](method.md) · [Inputs and sources](cases.json) · [Raw rows](../../public/evaluation/semantic-first.jsonl) · [Offline audit](../../scripts/semantic-audit.ts)

## What was known

The [previous ten-task study](../../docs/ascension-results.md) saturated its rules baseline. We chose a different construct, response adaptation across documented API schemas. A separate AI agent used the interface and operation vocabulary to write 16 tasks and their expected answers directly from the API references. The frozen protocol’s “team-authored” label refers to this AI-assisted project and its separate AI authoring agent. The preserved authoring notes use “by hand” for records the AI agent wrote directly from field descriptions. Pranav Pokkula led the project and requested comparative experiments. The corpus stayed outside the tracked tree until the solver was frozen. Commit [f68a707](https://github.com/pranav-pokkula/aftershift/commit/f68a707) froze the algorithm, prompt, scoring and protocol before opening that corpus. [17f1d9a](https://github.com/pranav-pokkula/aftershift/commit/17f1d9a) preserved the agent's files and checksums. The solver received only field descriptions, types, targets and scenario text. The scenarios are hypothetical, and the authoring agent shared this workspace. A held-back corpus here means held back from the solver development agent until after freeze. The model may know the public API documents.

The unit of analysis is one complete contract. One wrong field on any of its three examples loses the case. Each provider label appears once, but documentation families overlap, including three Google services. All examples use invented values. The same first call feeds every model arm. The revision control receives incorrect key names only for a complete, type-valid plan that failed a test. No such failure occurred. It made zero second calls. Its equality with the direct arm says nothing about its ability to revise.

| Arm | Feasible 1 · Wilson 95% | Feasible 2 · Wilson 95% | Unsupported 1 / 2 | All 1 / 2 |
| --- | --- | --- | --- | --- |
| Name, description, type, synonym and unit rules | 9/13 · 42.4–87.3% | 9/13 · 42.4–87.3% | 2 / 2 of 3 | 11 / 11 of 16 |
| Gemini 3.5 Flash-Lite alone | 13/13 · 77.2–100% | 10/13 · 49.7–91.8% | 0 / 0 | 13 / 10 |
| Gemini with one conditional revision | 13/13 · 77.2–100% | 10/13 · 49.7–91.8% | 0 / 0 | 13 / 10 |
| Rules with search | 13/13 · 77.2–100% | 13/13 · 77.2–100% | 3 / 3 | 16 / 16 |
| Gemini first with the same search | 13/13 · 77.2–100% | 13/13 · 77.2–100% | 3 / 3 | 16 / 16 |

Primary matched pairs on feasible tasks were 4 wins, 0 losses, 9 ties. Repeat was 2 wins, 1 loss, 10 ties, p = 1. Intervals describe binomial sampling uncertainty only. Purposive selection and correlation make inference to arbitrary APIs particularly weak. Repeats are not additional independent observations.

**Example.** On Square the matcher reused the tip for both total and tip. The first diner paid $18 including $2.25 gratuity. Gemini selected the inclusive amount and converted cents correctly. Search corrected the matcher after one failure. A different matcher with better payment terminology might also resolve this case on its first try.

| Feasible tasks only | Rules | Model first | Repeat model first |
| --- | ---: | ---: | ---: |
| Rejected whole adapters during search | 5 | 0 | 3 |
| Candidate positions to first match, summed over fields | 44 | 33 | 38 |
| Unnecessary final abstentions | 0 | 0 | 0 |

Positions are an offline ranking proxy. Verification still enumerates alternatives. Neither fewer failed rehearsals nor higher rank implies time savings. Bounded deterministic search is cheap here. Examples alone solve these tasks. With sufficient tests, rules are the practical low-latency choice. We have no evidence for labor savings over a human engineer.

## Failure accounting

Three impossible tasks specify null expected results. The oracle explicitly blocks every candidate. The two verified arms never release them, a check of the rejection mechanism with that oracle. This does not show autonomous detection of missing requirements. The first matcher declined two on type grounds, and proposed one unusable plan. The primary model produced two invalid proposals and one request error. The repeat produced three invalid proposals on those cases. A rejected mapping or a network failure is never scored as an intentional model abstention. The comparison rejects competing source paths but permits empirically equivalent operations on a single path. The new user-facing export gate requires unique operations too.

There were 16 logical requests in each run, with successful response telemetry for 15 then 13. Recorded responses report 16 then 13 transport attempts including one transient retry, and 6,628 then 5,410 total tokens. Missing response telemetry makes these lower bounds for all requests. Median successful-call elapsed time including any admission wait was 3,411 then 4,059 ms, ranges 789–49,399 and 864–41,997 ms. Bulk lab calls can wait for quota before their network deadline. The primary Twilio request and repeat OpenWeather, Drive and Discord requests threw generic errors. The frozen logger preserved only their exception names. Their precise causes are unknown. First-pass failures remain in both denominators. No replacement trials were substituted.

| Provider | Case | Feasible | Rules | Model 1 | Model 2 | Verified 1 | Failed rehearsals 1, rules / model |
| --- | --- | --- | --- | --- | --- | --- | --- |
| OpenWeather | fieldwalk | yes | × | ✓ | × | ✓ | 1 / 0 |
| Square | counter | yes | × | ✓ | ✓ | ✓ | 1 / 0 |
| Stack Exchange | recognition | yes | ✓ | ✓ | ✓ | ✓ | 0 / 0 |
| GitLab | shelf | yes | ✓ | ✓ | ✓ | ✓ | 0 / 0 |
| ExchangeRate-API | cache | yes | ✓ | ✓ | ✓ | ✓ | 0 / 0 |
| IPWhois | locale | yes | ✓ | ✓ | ✓ | ✓ | 0 / 0 |
| Google Drive | filing | yes | × | ✓ | × | ✓ | 2 / 0 |
| YouTube Data API | timeline | no | ✓ | × | × | ✓ | 0 / 0 |
| GitHub | publication | yes | × | ✓ | ✓ | ✓ | 1 / 0 |
| Discord | directory | yes | ✓ | ✓ | × | ✓ | 0 / 0 |
| Strava | training | yes | ✓ | ✓ | ✓ | ✓ | 0 / 0 |
| NASA APOD | observatory | yes | ✓ | ✓ | ✓ | ✓ | 0 / 0 |
| Twilio | outbox | no | ✓ | × | × | ✓ | 0 / 0 |
| Google Books | bookshop | yes | ✓ | ✓ | ✓ | ✓ | 0 / 0 |
| Open Library | reading | no | × | × | × | ✓ | 1 / 1 |
| Meilisearch | catalog | yes | ✓ | ✓ | ✓ | ✓ | 0 / 0 |

## Reproduce

After `npm ci`, run `node --import tsx scripts/semantic-audit.ts` at the project root with shasum available. It checks the frozen files, corpus, raw records and compact browser replay, recalculates request hashes where available, reconstructs feasibility, all arm decisions, attempts, proof subsets, statistics and the table. No model or database is needed. A hash verifies consistency with the committed observation. It cannot authenticate an inference provider.

For a new trial only, configure a local migrated database and confirmed free Gemini environment as in [the guide](../../docs/repair.md). Use a new destination, for example `node --env-file=.env.local --import tsx scripts/semantic-eval.ts evaluation/semantic/cases.json .private/repeat.jsonl`. This makes network calls. The corpus is now public and further runs count as regression tests. Keep this study separate from the interactive payment demo, whose Stripe case came from the AI-assisted solver development work.

