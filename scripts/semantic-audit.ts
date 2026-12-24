import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { digest } from "../lib/rehearsal";
import { context, instruction } from "../lib/semantic/planner";
import {
  compile,
  task,
  lexical,
  options,
  matches,
  rank,
  rehearse,
  testPlan,
  witness,
  type Plan,
} from "../lib/semantic/adapter";
import replay from "../public/evaluation/semantic-replay.json";
import cases from "../evaluation/semantic/cases.json";
const frozen = "evaluation/semantic";
for (const [cwd, list] of [
  [".", frozen + "/solver.sha256"],
  [frozen, "SHA256SUMS"],
  [".", frozen + "/observations.sha256"],
]) {
  execFileSync("shasum", ["-a", "256", "-c", list], { cwd });
}
const tasks = cases.map((t) => task.parse(t));
const rows = readFileSync("public/evaluation/semantic-first.jsonl", "utf8")
  .trim()
  .split("\n")
  .map((line) => JSON.parse(line));
assert.equal(rows.length, 2 * tasks.length);
assert.deepEqual(
  replay,
  rows.map((r) => ({
    id: r.id,
    repeat: r.repeat,
    plan: r.first.plan,
    error: !!r.first.error,
    invalid: r.first.invalid,
  })),
);
const arms = ["static", "model", "tools", "rules", "full"];
const sum = (a: number[]) => a.reduce((s, x) => s + x, 0);
const pct = (x: number) => Math.round(x * 1000) / 10;
function wilson(k: number, n: number) {
  const z = 1.95996398454,
    p = k / n,
    a = 1 + (z * z) / n,
    c = (p + (z * z) / (2 * n)) / a,
    d = (z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n))) / a;
  return [pct(c - d), pct(c + d)];
}
function paired(a: number, b: number) {
  let ways = 1,
    total = 1;
  for (let i = 1; i <= Math.min(a, b); i++) {
    ways *= (a + b - i + 1) / i;
    total += ways;
  }
  return Math.min(1, (2 * total) / 2 ** (a + b));
}
for (const [i, r] of rows.entries()) {
  const t = tasks[i % tasks.length];
  assert.equal(r.id, t.id);
  assert.equal(r.repeat, 1 + Math.floor(i / tasks.length));
  assert.equal(r.inputHash, digest(t));
  assert.equal(r.negative, !t.examples[0].expected);
  const sizes = t.targets.map(
    (k) =>
      options(t, k).filter((m) => t.examples.every((e) => matches(m, e)))
        .length,
  );
  assert.deepEqual(r.oracleSizes, sizes);
  assert.equal(r.feasible, sizes.every(Boolean));
  assert.notEqual(r.feasible, r.negative);
  const wrong = r.first.plan
    ? testPlan(t, r.first.plan).find((c) => !c.passed)?.failed
    : null;
  assert.equal(!!r.second, !!wrong);
  for (const a of [r.first, r.second].filter(Boolean)) {
    if (a.error) {
      assert(a.invalid && !a.plan);
      continue;
    }
    assert.equal(
      a.requestHash,
      digest([
        instruction,
        {
          ...context(t),
          ...(a === r.first
            ? {}
            : { prior: { plan: r.first.plan, failed: wrong } }),
        },
      ]),
    );
    if (a.plan) assert.deepEqual(a.plan, compile(t, a.plan));
    assert.equal(a.telemetry.mode, "live");
  }
  const a = rehearse(t, null),
    b = rehearse(t, r.first.plan);
  assert.deepEqual(r.deterministic, a);
  assert.deepEqual(r.combined, b);
  assert.deepEqual(r.witness, witness(t));
  const fieldCost = (p: Plan | null) =>
    sum(
      t.targets.map((target, i) => {
        const list = rank(t, target),
          chosen = p?.[i];
        if (chosen && t.examples.every((e) => matches(chosen, e))) return 1;
        const j = list.findIndex((m) => t.examples.every((e) => matches(m, e)));
        if (j < 0) return list.length;
        return (
          j +
          1 +
          Number(
            !!chosen &&
              !list
                .slice(0, j)
                .some((x) => x.op === chosen.op && x.path === chosen.path),
          )
        );
      }),
    );
  assert.deepEqual(r.fieldChecks, {
    lexical: fieldCost(null),
    model: fieldCost(r.first.plan),
  });
  const generic = r.second ?? r.first;
  for (const [index, p] of [
    lexical(t),
    r.first.plan,
    generic.plan,
    a.accepted,
    b.accepted,
  ].entries()) {
    const arm = r[arms[index]],
      invalid =
        index === 1 ? r.first.invalid : index === 2 ? generic.invalid : false;
    const checks = testPlan(t, p),
      valid = !!p && checks.every((c) => c.passed);
    assert.deepEqual(arm, {
      plan: p,
      valid,
      correct: !invalid && (p ? valid : r.negative),
      passes: checks.filter((c) => c.passed).length,
      wrongKeys: checks.map((c) => c.failed),
    });
  }
}
for (const repeat of [1, 2]) {
  const set = rows.filter((x) => x.repeat === repeat),
    positive = set.filter((x) => x.feasible);
  const wins = positive.filter(
      (x) => !x.static.correct && x.model.correct,
    ).length,
    losses = positive.filter(
      (x) => x.static.correct && !x.model.correct,
    ).length;
  const calls = set.flatMap((x) => [x.first, x.second].filter(Boolean));
  const valid = calls.filter((x) => x.telemetry);
  const latency = valid.map((x) => x.telemetry.latencyMs).sort((a, b) => a - b);
  const counts = arms.map((arm) => {
    const p = positive.filter((x) => x[arm].correct).length,
      all = set.filter((x) => x[arm].correct).length;
    return {
      arm,
      feasible: p,
      interval: wilson(p, positive.length),
      negative: all - p,
      all,
    };
  });
  console.log(
    JSON.stringify({
      repeat,
      counts,
      wins,
      losses,
      ties: positive.length - wins - losses,
      p: paired(wins, losses),
      failed: ["deterministic", "combined"].map((a) =>
        sum(positive.map((x) => x[a].attempts.length)),
      ),
      steps: ["lexical", "model"].map((a) =>
        sum(positive.map((x) => x.fieldChecks[a])),
      ),
      calls: calls.length,
      recorded: valid.length,
      attemptsRecorded: sum(valid.map((x) => x.telemetry.attempts)),
      tokens: sum(valid.map((x) => x.telemetry.usage.totalTokenCount)),
      latencyMs: [
        latency[0],
        (latency[Math.floor((latency.length - 1) / 2)] +
          latency[Math.floor(latency.length / 2)]) /
          2,
        latency.at(-1),
      ],
      exceptions: set
        .filter((x) => x.first.invalid)
        .map((x) => [x.id, x.first.error ?? "invalid"]),
    }),
  );
}
for (let i = 0; i < tasks.length; i++) {
  const x = rows[i],
    y = rows[i + tasks.length];
  console.log(
    "| " +
      [
        tasks[i].provider,
        x.id,
        x.feasible ? "yes" : "no",
        ...[x.static, x.model, y.model, x.full].map((a) =>
          a.correct ? "✓" : "×",
        ),
        x.deterministic.attempts.length + " / " + x.combined.attempts.length,
      ].join(" | ") +
      " |",
  );
}
