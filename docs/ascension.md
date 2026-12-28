# Ascension release record

Historical record of the December 24 Ascension build. See [Endgame](endgame.md) for the submission release.

## Baseline before implementation · 24 December 2026

GitHub main and the local checkout matched [1d4f852](https://github.com/pranav-pokkula/aftershift/commit/1d4f852dae1c4bcac062897b2e8d77dc76c2eb8d). Vercel production was READY at dpl_5TdatCAAf4VZ9NLErYRdKdyEG7uR. Verified a full private Git bundle before editing. Preserved the untracked film (SHA-256 aa25fd2c5066aca173334fb2a98c6a4bdbf4146283301ff86da4c42940dfc0d7), engineering handoff, earlier archives and raw evaluations. Baseline npm test yielded 23 passes and one skipped PostgreSQL integration check.

Retain the previous owner's internal rubric and weights throughout. These are reasoned assessments, with no external judge scores or win probabilities.

| Criterion | Weight | Start | Evidence and deductions |
|---|---:|---:|---|
| Engineering |35%|92|[Leased transitions](../lib/store.ts), [contracts](../lib/contracts.ts). Worker recovery lag, unclassified 503, one graph change.|
| Originality |25%|83|[Frozen](../public/evaluation/five-arm.json) and [retest](../public/evaluation/five-arm-retest.json) share a digest. Rules with rehearsal and Autopilot tied at 38/44 then 44/44. No demonstrated decision lift.|
| Utility and scale |25%|82|[Four inventories](../public/evaluation/public-inventory.json), [HTTP model switch](../public/evaluation/provider-migration-lite.json), [limited load](../public/evaluation/workflow-load.json). Fictional featured adapters and no customer trial.|
| Execution |15%|91|[Browser journeys](../tests/browser), [prior media](../media/README.md). Stale dates, no measured human comprehension, intermittent entry report.|

Weighted baseline 87.10/100. Routine inference uses the confirmed Flash-Lite configuration and durable allocations. Prior local Qwen server was offline at intake. Vercel returned a driver TLS mode warning for POST /api/workspace at 16:00:54 UTC in the retained 45 minutes. No error stack attributed the reported 503. The old handler drops exceptions and several unrelated failures share the same status. The warning does not establish a connection failure or cold start.

## Competition check

[Overview](https://zyrelyx-global-ai-hackathon.devpost.com/) · [Dates](https://zyrelyx-global-ai-hackathon.devpost.com/details/dates) · [Rules](https://zyrelyx-global-ai-hackathon.devpost.com/rules) · [Resources](https://zyrelyx-global-ai-hackathon.devpost.com/resources) · [Gallery](https://zyrelyx-global-ai-hackathon.devpost.com/project-gallery)

December 1–31 build window. Prepare for owner review by December 30 at 6 p.m. Eastern. Submission closes December 31, 2026 at 10:15 a.m. Eastern (20:45 IST). Organizer dates for judging are January 1–8 and results January 9, 2027. Count the duplicated utility heading once. Prize descriptions specify Adaption Labs infrastructure credits, keys and licenses worth $1,750 / $1,250 / $750 per member respectively, capped at four members ($7,000 / $5,000 / $3,000). Do not budget for a cash payout. Gallery unpublished on December 24. Published roles suggest evaluating adoption and economics (Carmen Ragg, consulting), measurement (Sai Santhosh, AI product and research), and product clarity (Kobi Tioro, AI product leadership). Individual preferences unknown.

## Progress

- 24 Dec · Reconciled private handoff and GitHub, preserved rollback point and original evidence. Rechecked all five organizer pages. Prepared pre-development scorecard.
- 24 Dec · Froze the [prospective protocol](../evaluation/ascension/protocol.md), inputs and oracle before implementing the compiler. Restored the pinned Qwen runtime locally.
- Pre-run correction · Type checking found a shifted column during serialization (auth string in expected, mapping in event). Restored mappings and event labels and renewed hashes before any inference or scoring. Inputs and protocol unchanged. The initial oracle at 9cc47fd is invalid.
- 24 Dec · First-run data in public/evaluation/ascension.json. Shared graph 19 TP with zero FP/FN. Static, rehearsed and full 10/10. Qwen B and D each 4/10. Optional-tool model declined nine proposals. Added a separately labeled tool-first stress control after inspecting this limitation. No claim of fresh confirmation.
- Reference development · Plain prompt and chat probes both got all four legacy tickets right but the two access tickets failed on chat. Separating roles alone still produced prose. Structured two-label chat output passed these development examples. The compiler repairs the missing response path. The schema was developer supplied. The 19-exchange HTTP run uses a real loopback model and a controlled retirement gate. Rollback under continuing disruption still returned 410.
- Generated cases identified an orphan shared node categorized as an app by topology. Added explicit inventory support. Database run passed 29 tests, 15 local browser checks passed, 12 source mutants detected. Aggregate measurements are tied to these versions.
- 24 Dec · Mandatory tool stress control matched 4/10. Supplemental Gemini agent matched 10/10 and 7/10 event labels on reused tasks. Added the input-bound Gemini proposal, independently checked retirement table and initialization retry. Re-ran the mutation harness with both recordings.
- 24 Dec · Application freeze [5b58b6b](https://github.com/pranav-pokkula/aftershift/commit/5b58b6b6df019adccefa4039d75a914c47d72870). Repeated local tests exhausted the development session budget. The release build passed 16/16 on a fresh isolated PostgreSQL database. Verified staged authorization, reload, probe, restoration and exported evidence before promoting dpl_8aYMeYhwLzV5oztXWkFucQQmkrY5 to [production](https://aftershift-nine.vercel.app/workspace?start=compiler). Prior deployment retained. Five fresh [signed-out journeys](../public/evaluation/asc-public.json), [live inference](../public/evaluation/asc-live.json) and [three local process starts](../public/evaluation/asc-starts.json) passed.
- 24 Dec · Added an interrupted-lease test after the application freeze. The full local database run passed 30/30. Final film uses real local footage of the frozen build. The first render exposed a diagram margin issue. The revised render passed layout, caption comparison and full decode. Owner review and publishing remain outstanding.

## Post-release assessment

The same evaluator applied the three perspectives independently to the evidence. These are internal judgments. No external reviewer supplied scores. [Measurements and methodology](ascension-results.md) · [Competitive landscape](related-work.md)

| Criterion | Baseline | Final | Basis for change and remaining deduction |
|---|---:|---:|---|
| Architecture, 35% |92|94|Strict transforms, repeatable certificate, stale approval defenses and tested worker recovery. Multi-job execution, a full worker kill and incident attribution remain open. A targeted operational drill is feasible. Broad production orchestration is outside this freeze.|
| Innovation, 25% |83|87|A real response mismatch drives an independently checked patch. The proposed action space is small. No lift over strong rules. Independent challenge design would be valuable before judging if a reviewer is available.|
| Utility and scale, 25% |82|85|Two supported interfaces and shared-budget exact planning improve practical coverage. Synthetic workload, four public SDK inventories, no customer study and no production traffic. A short consented study is feasible. Enterprise validation is not established.|
| Execution, 15% |91|94|Five public browser profiles, measured rollback and a captioned private film. Human readability and final hosted video link still need owner review. Both are feasible before submission.|

Weighted result = 0.35 × 94 + 0.25 × 87 + 0.25 × 85 + 0.15 × 94 = **90.00/100**, up from 87.10. The requested 95 threshold was not reached.

- **Systems perspective.** The meaningful proof is that a failed reader cannot be installed. A replay verifier recomputes the chain. Approval is an application event and the seal is a consistency check. Anonymous access, manual incident diagnosis and loss of an entire storage region remain practical limits.
- **AI research perspective.** A hosted model synthesized the correct response projection. A simple rule achieved the same result. The new corpus has a ceiling effect, four correlated Google tasks and no feasible first failures. The original control and a stronger hosted control both matter more than the weak local baseline.
- **Product perspective.** A developer can find two affected apps and see why restoration still needs a functioning previous service. Public repository inspection works but requires manual confirmation. There is no measured reduction in human triage time or evidence of willingness to pay.

**Competitive, but material weaknesses remain.**
