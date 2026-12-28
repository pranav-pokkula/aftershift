# How many questions does it take to identify a policy?

[Explore each task](https://aftershift-nine.vercel.app/#study) · [Protocol](protocol.md) · [Authoring notes](method.md) · [All cases](cases.json) · [All 40 records](../../public/evaluation/policy.jsonl) · [Replay](../../scripts/policy-audit.ts)

A correct policy suggestion can identify a particularly useful missing test. In the first paired run, **Gemini-guided search used 107 additional answers where balanced search used 179**. That saved 72 answers (40.2%). With a budget of eight, 15 policies could be identified instead of seven. All three methods eventually identified all 18 supported rules.

## What was fixed in advance

Commit [084e798](https://github.com/pranav-pokkula/aftershift/commit/084e798) fixed the solver, prompt, controls and protocol before the solver development agent opened the cases. [2a135e9](https://github.com/pranav-pokkula/aftershift/commit/2a135e9) preserves the author’s material. A separate AI agent in this workspace knew the rule language, produced the cases and checked the labels. References to the solver team in the preserved authoring notes refer to the AI-assisted project led by Pranav Pokkula, its sole human participant. Executable label checks and scoring ran automatically. This was a blind development split with a shared environment. No independent human validation took place. Two cases include quoted instructions as distractors. The public rewards demo is separate.

The solver enumerates 2,740 distinct six-input Boolean functions. Each has a conjunction of two through four signed conditions, with up to two separate positive overrides. Each task begins with the same four input masks. A simulated decision function supplies the answers. Only those answers can eliminate rules. A successful proposal changes the order of questions. The stopping criterion is one remaining rule.

* Balanced search asks for the most even partition, a finite instance of [generalized binary search](https://arxiv.org/abs/0910.4397).
* The text matcher ranks surviving rules using descriptions, synonyms, token weights, negation and exception cues. It benefits from the initial answers.
* Gemini 3.5 Flash-Lite sees domain, prose, fact names and descriptions. It gets no examples, answer key or feedback. Both proposal methods ask which input would eliminate the most alternatives if the proposal were correct. They return to balanced search on contradiction. Unavailable or malformed proposals start with balanced search.

## Paired observations

| Method | Extra answers | Median | Identified by eight | Exact initial proposal | Correct nonseed decisions |
|---|---:|---:|---:|---:|---:|
| Balanced | 179 | 9.5 | 7/18 | — | — |
| Text matcher | 173 | 9 | 8/18 | 1/18 | 817/1,080 |
| Gemini, first run | 107 | 5 | 15/18 | 15/18 | 1,008/1,080 |
| Gemini, repeat | 95 | 5 | 17/18 | 15/18 | 957/1,080 |

A missing prediction earns zero on nonseed decisions. For the first run, Gemini used fewer, equal or more answers than balanced search on 15, 1 and 2 tasks respectively (two-sided exact sign test on 17 non-ties, p = 0.00235). Against text matching the counts were 15, 2 and 1 (p = 0.000519). On repeat the counts were 15, 3 and 0 against balanced search and 16, 2 and 0 against text matching. The repeat used the same tasks. We did not pool trials or treat the 64 inputs as independent samples. These unadjusted tests describe the selected cases under a symmetric independent sign null. Shared construction limits statistical generalization.

**Failures matter.** A wrong suggestion on departure used 17 answers versus 11, grant took 16 versus 14, and the first inbox request hit the model minute allocation. Inbox stayed in the denominator with balanced search. Across all 20 attempts per run there were 19 and 20 returned responses with 6,777 and 7,059 reported tokens respectively. Of two unsupported policies, Gemini explicitly declined both initially and one on repeat. The other repeat produced an invalid response. Unsupported cases were scored for abstention only.

**Exploratory control added after scoring.** Rotate suggestions by one through 17 places among the supported cases, keeping each proposed role tied to its bit position. Keep the actual labels and solver fixed. Totals rise to 173–193 on the first run and 173–191 on repeat. This is consistent with the importance of matching the interpretation to the specific task. It is a sensitivity check using the same outputs.

## What this buys

The effect concerns additional decisions when labels are expensive and a trustworthy respondent is available. Counting the four existing examples per case changes first-run totals to 179 for Gemini and 251 for balanced search. A separate exhaustive check of all 64 patterns would add another 1,152 decisions to each. If a reliable function is already cheap to run, direct enumeration may be more practical. No human time, latency savings, production benefit or advantage over every solver was measured. A missing fact, a noisy label or an out-of-language rule can invalidate uniqueness. Fresh cases are needed for future generalization tests.

## Reproduce offline

Use Node 22.20+ in the supported range and run from the repository root. The audit validates the hashes, named conditions, responses, every question and compact UI data. It makes no model calls.

```sh
npm ci
node --import tsx scripts/policy-audit.ts
node --import tsx scripts/policy-control.ts
node --import tsx scripts/verify-policy-runs.ts
```

[CLI and production walkthrough](../../docs/endgame.md) · [Earlier schema adaptation experiment](../semantic/results.md)
