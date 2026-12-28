# Recovery decisions under controlled disruption

Historical portfolio comparison and confirmation study. See the [Endgame policy study](../evaluation/policy/results.md) for the submission release's primary comparison.

The follow-up includes the rules-plus-rehearsal control, 60 additional operating conditions and genuine Gemini/Qwen migration. [Engineering validation](engineering-validation.md)

## Release confirmation

Twenty-four initial labels were committed at 75b84de before the first comparison. The first system matched 22, including seven of nine feasible migrations. Both misses were abstentions on unfamiliar retirement language. A narrower live classifier improved corroboration, while the same two cases still blocked. After that experiment we froze 16 additional labels at fad515a and expanded the common source vocabulary for withdrawal and conditional language. Results on the original 24 are a retest. The 16-case set is a separate confirmation, authored within the same AI-assisted project. The three demonstration notices and three repeated observations are reported separately.

| Method | Initial 24 (first pass) | Original 24 (release retest) | Separate 16 (release) | Valid choice on 7 feasible | Correct abstention on 9 |
| --- | ---: | ---: | ---: | ---: | ---: |
| Catalog-aware static rules | 20 | 22 | 14 | 6 | 8 |
| Conventional local Qwen | 0 | 11 | 6 | 0 | 6 |
| Full planning with rehearsal removed | 13 | 13 | 9 | 1 | 8 |
| Full Autopilot | 22 | 24 | 16 | 7 | 9 |

One case has multiple applications sharing one capability. Others change demand, budgets, version, contract evidence, graph topology or an adapter response. A correct abstention includes cases where the quota already covers known demand. The final 16-case result includes seven successful post-approval checks and seven exact graph restorations. The three fixed-seed repeats reproduced the full system’s three selected outcomes. These cases share a catalog and one behavioral contract. External validity and participant usability remain unmeasured.

**Fairness.** All methods receive the same source facts available in the notice, graph, requirements and catalog. Static rules use the same dependency traversal and hard constraints, inspect the declared response shape and choose the least costly compatible candidate. Qwen alone receives the same raw graph, catalog and requirements in one prompt, with an explicit unit and format guide in the release experiment. Its result is scored as a recommendation. The full workflow uses up to two model calls, graph and constraint tools, executable adapters and replanning. The ablation scores the first statically eligible full-system nomination before execution. The two standalone baselines and ablation have no execution or rollback capability. Only the full harness grants simulated operator approval, using the same sealed command that the browser uses. No oracle labels, hidden faults or assertion outputs are passed to the models. Correctness is membership in the fixture’s acceptable set, or null for abstention. The qualifier “held out” describes label freezing, not independent human or third-party validation.

**What drove the difference.** A static rule with format information can reject Meridian. A malformed Relay response during credential recovery is invisible in the catalog. Rehearsal selects Cedar when affordable, and otherwise blocks. On the 16 confirmation cases this accounts for both additional correct decisions over rules. On this suite there is no demonstrated incremental recovery advantage for AI over equivalent rules *with* behavioral rehearsal. Qwen’s value as a general-purpose notice interpreter remains an open question.

**Model reliability and cost.** The older guarded extraction agreed with 1/3 end decisions. In the release, the live local pipeline reached 3/3 on those same development scenarios. On confirmation, 13/16 provider-and-event outputs were corroborated by the source rules. The other three used deterministic fallback. The server extracts dates, versions and limits separately. This is a narrower model task than the original free-form extraction. Outcome agreement includes recovery from model error and is distinct from raw extraction accuracy. On confirmation, the standalone model used 16 requests and 13,814 reported tokens. Full Autopilot used 27 requests and 6,924 reported tokens. Median standalone request time was 2.81 s and full investigation time was 1.90 s. These are local in-process harness measurements with a warmed model. Browser, persistence and network latency are measured separately. No provider fees were incurred. Electricity cost was unmeasured.

**Reproduction.** Start the pinned local server described in [evaluation.md](evaluation.md). Use the published catalog, the two fixed label files, and one model server slot. The runner writes a new result file. The weights SHA-256 was rechecked. Temperature is 0, seed 41, cap 450 completion tokens per request. Local runtime, tokenization and machine load can affect timings and outputs. Raw prompts can be reconstructed from the checked-in harness. The report contains raw model choices, interpreter classifications, planner nominations, latency, usage, observed failures and the oracle result for each method.

```sh
AFTERSHIFT_LOCAL_MODEL=true node --import tsx scripts/compare.ts
node --import tsx scripts/reference-service.ts
node --import tsx scripts/evaluate.ts public/evaluation/results.json
```

[Final raw outputs](../public/evaluation/comparison.json) · [First run](../public/evaluation/comparison-first.json) · [Classifier refinement](../public/evaluation/comparison-classifier.json) · [Reference HTTP execution](../public/evaluation/reference-http.json)

The deterministic impact oracle separately observed 36 matched nodes, zero extra and zero missed across 18 fixtures. Precision, recall and F1 are 1.00 for these graph expectations. This does not measure dependency discovery from arbitrary source repositories. The release does not claim 95% real-repository discovery F1. Public GitHub discovery is bounded, pinned and separately exercised.

The SDK discovery experiment uses eight synthetic pinned repository listings, including duplicate evidence, a negative case, Python requirements, peer dependencies and lockfiles. It recovered 12/12 labeled SDK dependencies with zero extras, including all six designated critical dependencies. Micro-averaged precision, recall and F1 were 1.00. File selection, network latency and actual business criticality in an arbitrary repository are outside this measurement. Run `node --import tsx scripts/discovery-evaluation.ts`. [Inputs, outputs and timings](../public/evaluation/discovery.json)

On confirmation, incorrect non-null recommendations were 2 for rules, 6 for Qwen, 7 for the verification ablation and 0 for full Autopilot. Only the full harness implements sandbox apply. Across the defined authorization tests, failed, stale and cross-session approvals produced zero observed bypasses. Final verification failure restored the graph and issued no committed receipt.
