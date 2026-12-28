# Find the missing test

Endgame is the submission release of AFTERSHIFT, created and led by Pranav Pokkula as the sole human participant. ChatGPT and Codex assisted development. The measurements below come from automated checks and synthetic policy experiments. [Development methodology](../README.md#creator-and-development-methodology)

[Live sandbox](https://aftershift-nine.vercel.app/) · [Paired study](../evaluation/policy/results.md) · [Public session records](../public/evaluation/endgame) · [Earlier payment workflow](repair.md) · [Architecture](architecture.md)

A refunded $80 order still earns 80 points. Four examples pass under **759 different policies**, including the defective one. The demo asks which other orders would settle the question. Try **Find missing tests**. Then **Limit to one check**. A plausible interpretation alone is insufficient to approve a change.

## Follow one live proposal

[Session zero](../public/evaluation/endgame/initial-0.json) started with 2,740 six-flag policies. Four inherited examples left 759. Gemini read the policy and six descriptions, then proposed membership and a minimum spend, excluded refunds and preserved a goodwill override. It never got the test answers. The following inputs were selected by the solver at runtime.

| Mask | Facts that are true | Reference | Remaining |
|---:|---|---|---:|
| 31 | Minimum, refund, membership, gift wrap, express | Deny | 20 |
| 13 | Minimum, membership, gift wrap | Award | 3 |
| 1 | Minimum | Deny | 2 |
| 4 | Membership | Deny | 1 |

The first row exposes the refund bug. Even after that failure, 20 rules fit. Three more answers isolate a rule. Balanced search needs nine questions on this task. The solver never uses a model's confidence as a label.

```mermaid
flowchart TD
  B[Policy and six named facts] --> M[Gemini or cached interpretation]
  M --> Q[Select a distinguishing input]
  T[Initial tests] --> S[Surviving rules]
  S --> Q
  Q --> R[Independent reference or CLI respondent]
  R --> F[Discard rules inconsistent with answer]
  F -->|many| S
  F -->|none or budget exhausted with ambiguity| H[Withhold]
  F -->|one in sandbox| V[Compare all 64 reference answers]
  V -->|mismatch| H
  V -->|all pass| A[Explicit approval bound to scope, version and digest]
  A --> D[Recheck and commit in PostgreSQL]
  D --> U[Probe, reload or roll back]
```

The browser uses a [separate reference function](../lib/policy/session.ts) as the simulated store and evaluates the old policy and baseline for comparison. The question count measures the identification stage only. Full verification is cheap here. With cheap exhaustive access, a developer could simply enumerate. In real use the CLI can ask a policy owner for the missing labels. Someone must know the desired behavior. A six-flag abstraction cannot establish whether the facts themselves are complete.

## Bring a policy to the CLI

Use Node 22.20+ or 24, run `npm ci` and copy [the example](../public/examples/reward-policy.json). Declare exactly six distinct alphabetic keys and their meanings. Bit zero is the first fact. A mask from 0 through 63 sets each true bit. Supply known decisions as Boolean `allow` values. A supported rule requires two to four positive or negative conditions together, with zero through two independent positive overrides. All roles are disjoint.

```sh
node --import tsx scripts/policy.ts learn public/examples/reward-policy.json > candidate.json
node --import tsx scripts/policy.ts check candidate.json public/examples/reward-answers.json
node --import tsx scripts/policy.ts audit public/evaluation/endgame/initial-0.json
node --import tsx scripts/policy.ts check public/evaluation/endgame/tests-0.json public/examples/reward-answers.json
```

Answer y, n or stop. A partial session exits with status 2. Pass that file back to learn to resume. Check without a reference file validates uniqueness and the mapping. With a file, check compares every decision with the 64 Booleans in mask order. Use a separately maintained table for your own case. The supplied table covers only Rewards. Test cases contain synthetic facts. Imported JSON is data only.

Default learning is offline. An explicit `--live` after the input file sends the brief to Gemini and needs the migrated local database, configured server key and confirmed free tier described in [setup](../README.md). Use only approved non-sensitive inputs. The web demo sends the fixed synthetic brief. [Check the study offline](../evaluation/policy/results.md#reproduce-offline).

## Why Gemini stopped answering

The old workspace counter reserved two attempts on each hosted action in case a retry was needed. Its four-attempt lifetime allowance could block action three even if only two actual requests had run. This was a local admission failure. A provider or shared limit is still possible.

The [new meter](../lib/model-quota.ts) admits up to four actual attempts per workspace in a sliding 60 seconds across tiers. Each transient retry needs admission. Hosted workspace accounting shares the transaction with the global gate. A denied admission rolls back. The judge lane retains four routine attempts per minute and 160 per rolling day, plus token limits, shared concurrency and provider cooldown. A provider 429 does not trigger model hopping. Admission still limits new sessions to 40 per network bucket per hour. These limits can affect a shared venue.

A valid suggestion matching the current input and prompt can be reused within the session. Reuse is visible, skips inference and recomputes evidence. It never reuses approval. **Request fresh Gemini analysis** explicitly attempts inference again under the same limits. Model errors fall back to labeled balanced search. The offline CLI also works during a database outage, while sandbox approval requires persistence. [Concurrency and expiry tests](../tests/quota.test.ts)

## Deployment evidence · December 25, 2026

Application build [98453ef](https://github.com/pranav-pokkula/aftershift/commit/98453ef) replaced the previous alias target after a staged test of tickets, payments and rewards in one workspace. There was no schema change. The staged check exercised three live requests, reuse, install, reload and restoration. A local repeat test had previously caught a lost preference for deterministic mode after reload. The fix passed the 10-session local repeat, 40 automated tests and 21 browser tests.

[Public report](../public/evaluation/endgame/report.json) · [Browser driver](../scripts/policy-health.mjs) · [Offline checker](../scripts/verify-policy-runs.ts)

* Ten fresh, signed-out Chromium contexts at widths from 360 to 1440 completed preview, export, approval, reload, goodwill probe and rollback. All five one-check challenges withheld approval. Four extra cycles reused a suggestion in the first workspace.
* Nine first requests used live Gemini, each needing four questions. [One hit the shared minute limit](../public/evaluation/endgame/initial-3.json) and needed nine. The last session completed three live analyses, including two [explicit](../public/evaluation/endgame/fresh0-9.json) [refreshes](../public/evaluation/endgame/fresh1-9.json) using the same workspace. No lifetime counter failure recurred.
* Median click-to-preview was 2.125 s. Median navigation through first rollback was 3.295 s, including automated controls and variable screenshot work. These are paced scripted checks from one environment. They cannot predict concurrent capacity, future inference availability or human completion time.
* Run `node --import tsx scripts/verify-policy-runs.ts` to recompute the published exports. Receipts have consistency hashes, not identity signatures. Browser observations and telemetry are project measurements. For a new offline-model run, serve an isolated migrated build on loopback, install Playwright Chromium and use `node scripts/policy-health.mjs http://127.0.0.1:3100 local-results` with a new directory. Pass that folder to the checker.

## Skeptical review

| [Rubric](https://zyrelyx-global-ai-hackathon.devpost.com/) | Previous release | Current evidence and remaining risk |
|---|---|---|
| Engineering 35% | Bounded adapter and reversible changes | Active questioning, independent rechecks, transactional admission and replayable traces. Database availability still matters. |
| Innovation 25% | Inconclusive improvement in first guesses | Fewer answers on a frozen task set, including a wrong-policy control. Active learning itself is established work. |
| Utility and scale 25% | Synthetic repairs and local CLI | A policy owner can answer prompts and export regression tests. Human effort and adoption remain unmeasured. |
| Execution 15% | Payment walkthrough | First question exposes a concrete bug. All ten sessions completed with one fallback. A venue can still saturate shared limits. |

The strongest claim is reduced demand for labels in a specific rule language. The strongest objection is that a cheap oracle makes those savings irrelevant. The CLI addresses the case where a human is the authority, but that use still needs validation with real teams. The [older scorecard](first-release.md) is a historical internal estimate. No new external score or rank is established. [Competition research](first-place-landscape.md)
