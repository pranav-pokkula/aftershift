# Competition release record

The entries below record successive releases. The current application is the [Endgame build](endgame.md).

The original baseline and rollback source was 2aadb05ff481df8df5e753eb1318e03ad57ad9d8 on local and public main. Existing Vercel deployment dpl_8KSKsDjVB4ZsgoSqtBZHv4BZ4ErZ and .private/film/AFTERSHIFT.mp4 are the stable checkpoints. Rechecked SHA-256 a9b2eeb2588f04a3f3b230d83f7c3e10aa11c03cdf3ce36351ab4fe825d0a507 and 174.9 s H.264/AAC/subtitle streams.

Dec 5 ET. Baseline npm run verify passed format, types, 11 regression tests, 107 reference labels, production build. Median traversal of 4,097 nodes was 0.985 ms. All seven anonymous production browser workflows passed in 14.7 s. The shortest manual workflow showing a failed candidate and a passing alternative requires five clicks from Overview to a recommendation, then approval and rollback. The historical capture adds optional failure injection and inspection. No usability participants.

Evaluation labels in evaluation/held-out.json were specified before building or scoring the release. Synthetic scenario author and implementation author overlap. Separate development fixtures are the three existing demo notices. For each held-out row the last array lists all acceptable recommendations, with an empty array requiring abstention. Graph variants alter topology, requirements, budget or a simulated provider fault. A quota above known demand requires no migration.

At baseline, the stage was implementation. Next: exercise the new workflow, collect comparative evidence, inspect rendered UX, verify release and refresh submission media. Hosted model billing and human eligibility unverified. No paid requests authorized.

First comparative run on the frozen 24 fixtures: static rules 20 correct, direct local Qwen 0, verification removed 13, full workflow 22. The model consistently picked Bloom; the full workflow recovered seven of nine feasible migrations and abstained on both unsupported retirement paraphrases. Rules and the full workflow correctly abstained on 14 and 15 respectively (see raw data for per-method counts). Three seeded development cases yielded 2/3 full decisions. Next refinement reduces live extraction to source selection and gives the conventional model clearer instructions for interpreting volume, units and response shape. The original primary holdout stays frozen; subsequent runs on it are follow-up measurements. Eight local browser workflows passed; initial one-click recommendation 205 ms.

Release candidate. The final classifier delegates literal value extraction to the source rules. A separate 16-case confirmation set was committed before expanding retirement language. Results were 14 static, 6 model alone, 9 without rehearsal and 16 full. Seven of seven applicable changes passed final verification and rolled back. Results on the original 24 are a retest. Candidate passed strict build, 16 regression tests, 107 reference labels, 10 local browser workflows including interrupted transport and failed final verification, 8 discovery fixtures, 4 HTTP adapters and 25 automated screen/viewport accessibility scans. Baseline production manual median 1.025 seconds over three fresh automated sessions; five clicks to a passing decision. Hosted credentials absent. No schema migration or new service. Next: verify staged production build, promote, measure public workflow and finish media checks.

## Verified public checkpoint

Production alias https://aftershift-nine.vercel.app serves application commit 6d1eb8f1aed751d9e1cec8e05db2a8a22c57fd3a from staged deployment dpl_BAYjXhqVpbWdjXVs445XHWGgSHef. Pre-promotion checks completed replay, failed/passing adapter selection, post-approval verification and rollback. Ten signed-out browser workflows then passed on the alias in 19.3 s, including lost-checkpoint recovery and failed final verification. The same commit passed [GitHub Actions](https://github.com/pranav-pokkula/aftershift/actions/runs/47603903297).

The three release browser observations were 838, 841 and 840 ms from Run Autopilot to recommendation. The median through rollback was 1.140 s. Baseline was five clicks, 1.025 s to recommendation, 1.426 s through rollback. The timer excludes human reading time. Public axe-core checks returned zero reported WCAG A/AA violations and zero document overflows across landing, overview, Autopilot, applications and evaluation at 360, 390, 768, 1280 and 1440 px. This was scripted Chromium testing, with no human usability participants.

The 197.7-second replacement film passed full video/audio decode, 24 caption comparisons, opacity/motion/layout checks and an audio-level check. Its SHA-256 is fdfba887491bdd51a87b80b93f6c2880e33f664f7b24439bb64614b5f538331e. Production continues using its existing database on the same Hobby project. Incremental purchases and paid API charges were $0. Owner actions are final film review and hosting, eligibility and form verification, and personal submission. Hosted AI still lacks a confirmed free-tier credential. The prior app deployment and film remain available for rollback.

## December 24 · Response adaptation release

- Preserved the Ascension baseline at 690f306 in a verified private Git bundle. The original ticket study saturated the controls. [Research and strategy](first-place-landscape.md) covers eight event-linked projects, competitor evidence boundaries and the three listed judges.
- Froze the solver at f68a707, challenge at 17f1d9a and [test records](../evaluation/semantic/results.md) at de05d86. Raw first run and repeat include four request errors. The model leads the primary lexical comparison. The verified solvers tie. No repeat was substituted.
- Built and tested the signed-out payment simulator, independent consumer boundary, witness explanation, private contract editor, CI check and interactive paired comparison. Filmed de05d86 on the local production build. The wrong live selection motivated a clearer failure explanation. Type checking caught a missing optional guard in the new message. Fixed it before deployment.
- [Release record](first-release.md) covers e31e5ef, the admission limit, clean-database rerun, staged and public checks, the initial mutation miss and the direct assertion. All ten distinct public sessions yielded a wrong proposal and a successful verified repair. Retain the old alias target for rollback. The [Ascension entry](ascension.md) and older logs above are historical.

## December 25 · Policy discovery

- Preserved 0805be0 and the prior deployment. Froze search at 084e798, then recorded the separate AI agent’s cases at 2a135e9. [Paired study and post-hoc control](../evaluation/policy/results.md) retain both complete runs and the allocation failure.
- Replaced two-at-a-time lifetime reservations with one admission per attempt in a rolling window and labeled suggestion reuse. Preserved the hosted budgets. A local repeat exposed a reset model preference on reload. Added regression coverage and reran the ten journeys.
- Promoted 98453ef after staged checks. [Ten public journeys](endgame.md) completed with nine initial live responses and one balanced fallback. Two additional fresh analyses in the last session succeeded. Captured the same application build locally with live inference. The private 224.1 s film passed full decode, loudness, picture and 27 subtitle comparisons. Owner review, film hosting and formal submission remain separate.

## December 28 · Submission documentation freeze

- Recorded Pranav Pokkula's role as creator, project lead and sole human participant, along with the ChatGPT and Codex development credits. Clarified attribution in the result reports while preserving the frozen protocols, inputs and results.
- Updated the private Devpost draft, closing film credits and owner-review materials for Endgame. Earlier walkthroughs and reports remain labeled as historical. Application build 98453ef and its verification evidence remain the deployed release.
