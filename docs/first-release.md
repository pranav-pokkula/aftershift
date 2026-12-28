# Release review · December 24, 2026

Historical record of the December 24 payment release. See [Endgame](endgame.md) for the submission release.

**Competitive, with material weaknesses remaining.** The most persuasive moment came during filming. Gemini selected the full authorization on the second live request. The partial capture test caught it. The corrected proposal survived independent consumer checks. A model can be wrong and the sandbox can still recover. [Try the failure](https://aftershift-nine.vercel.app/payment) · [Architecture](repair.md) · [Study](../evaluation/semantic/results.md) · [Competitor review](first-place-landscape.md)

## Release gates

The prior [Ascension release](ascension.md) remains the rollback point at source 690f306 and deployment dpl_8aYMeYhwLzV5oztXWkFucQQmkrY5. The new build is [e31e5ef](https://github.com/pranav-pokkula/aftershift/commit/e31e5efe3ec3280f413227ccedb2a70e18564934), deployment dpl_D4pCzGTWXcTmxn1Z4TQTjYFWMxqU. No schema migration or new external integration was required. Rollback of hosting is separate from demo reader restoration. Restore active sandbox readers before changing releases.

- 36/36 local tests with PostgreSQL, formatting, TypeScript, the legacy evaluation and optimized build passed. 19/19 Playwright tests passed in 16.1 seconds on an empty migrated database. A run against the previously used development database passed 14 and failed five after hitting the 40-session limit. PostgreSQL showed 40 and the error page reported the session limit. We did not change the cap. A clean run measures functionality within quota. Shared IP limits remain a real deployment constraint.
- Protected staging passed the ticket replay and the payment ambiguity veto, hosted Gemini proposal, approval, reload and undo before promotion. The earlier capture build de05d86 also passed. The final build adds the rejection explanation at the primary action and a detailed failed-attempt line. The film uses the earlier capture with the same solver and outcomes.
- [10/10 public Chromium sessions](../public/evaluation/journeys/report.json) completed on December 24 at widths 360–1440. All requested live inference and obtained valid Gemini responses. **All ten suggestions picked the wrong source, amount.** Example 3 rejected each one. Search selected amount_captured for all ten. Every saved postcheck passed on all three purchases. All ten restores brought back the original behavior, confirmed by the three failed checks in each exported receipt. The offline verifier recomputed all ten distinct workspace records.
- Median time from the repair click to preview was 1.599 seconds (range 0.843–3.337). Median time from navigation through approval, reload, slider tests and restore was 2.980 seconds. Four journeys also ran a new browser-only response, three removed partial tests first, and three continued to ticket migration and rollback. Requests were paced at least 17 seconds apart for live inference. This is a small sequential sample from one machine. The repeated payment input is one task, separate from the study. No simulated humans, parallel venue traffic, upstream Stripe calls or uptime guarantee.
- The study audit replays all 32 rows offline. The shipped comparison includes the raw request failures, weak repeat and negative cases. The ticket experiment still has separate [HTTP recordings and local reproduction](compiler.md).

## Fault tests

[Payment tests](../tests/repair.test.ts) exercise malformed data, untrusted paths, inherited properties, invalid ranges, rejected proposals, stale/cross-workspace approvals, mismatched evidence, blocked resets, rate limits and timeouts. [The browser suite](../tests/browser/repair.spec.ts) covers ambiguity, approval, reload, both sides of the reward cutoff, restore, evidence export, an unseen response and recorded failures.

An initial [10 of 11 selected defects](../public/evaluation/repair-mutations-before.json) were detected. Disabling the inner ambiguity veto escaped because the independent uniqueness rule still stopped approval. We added a direct check on the search result. The [repeat caught all 11](../public/evaluation/repair-mutations.json). The earlier ticket and portfolio mutation suite caught all 12 selected changes on this checkout. These are targeted faults chosen by the developers, not a vulnerability assessment or general defect detection rate.

```sh
node scripts/repair-mutate.mjs
node scripts/asc-mutate.mjs
node --import tsx scripts/semantic-audit.ts
node --import tsx scripts/verify-journeys.ts public/evaluation/journeys
```

For a fresh ten-session local test use an isolated migrated database, start the server on 127.0.0.1:3100 and run `node scripts/repair-health.mjs http://127.0.0.1:3100 .private/new-report`. The default is deterministic. The optional --live flag makes real model requests where enabled. The public measurements used the signed-out production alias with --live. A completed workflow and a successful model response are reported separately. No login or deployment protection bypass was used for public checks.

## Skeptical review

The numbers below are internal judgments under the [organizer weights](https://zyrelyx-global-ai-hackathon.devpost.com/). They are not judging results or probabilities. The baseline is the preceding release.

| Criterion | Weight | Before | Now | What could still cost points |
|---|---:|---:|---:|---|
| Architecture | 35% | 94 | 95 | A constrained compiler, independent assertions, idempotent commits and observable undo are convincing. A dead database still blocks approval. Session postchecks and CLI checks cannot certify external rollout. |
| Originality | 25% | 87 | 90 | Showing the smallest distinguishing example and a passing-but-ambiguous veto is memorable. Schema matching and testing are established techniques. AI added no final coverage here. |
| Utility and scale | 25% | 85 | 88 | Private inputs and an executable CI check provide a developer handoff. No measured adoption, human time saving, deployment integration or arbitrary recovery. |
| Execution | 15% | 94 | 95 | A visible $38 discrepancy makes the problem legible. A full venue, a degraded provider, or unfamiliar terms could still derail the live walkthrough. |

Weighted estimate 92.00/100 versus 90.00. The largest uncertainty is how much value judges assign to a first guess when enumeration is cheap. A reviewer prioritizing production adoption may prefer an entrant making actual pull requests. One prioritizing failure containment can independently test why a green HTTP response or a correct-looking model answer is insufficient. Neither perspective establishes a rank.

