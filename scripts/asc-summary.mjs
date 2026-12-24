import { readFileSync } from "node:fs";
const rows = JSON.parse(
  readFileSync("public/evaluation/ascension.json", "utf8"),
);
if (rows.length !== 100) throw Error("Incomplete run");
function interval(n, k) {
  const z = 1.96,
    p = k / n,
    c = (p + (z * z) / (2 * n)) / (1 + (z * z) / n),
    r =
      (z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n))) /
      (1 + (z * z) / n);
  return [c - r, c + r].map((v) => Math.round(v * 1000) / 10);
}
const arms = [];
for (const repeat of [1, 2])
  for (const arm of repeat === 1 ? "ABCDEF" : "BDEF") {
    const x = rows.filter((r) => r.arm === arm && r.repeat === repeat);
    const count = (fn) => x.filter(fn).length;
    const calls = x.flatMap((r) => r.calls);
    const correct = count((r) => r.decision);
    const positive = (r) => !!r.expected.expected;
    const failed = (r) => positive(r) && r.plan.trials[0]?.failure;
    arms.push({
      repeat,
      arm,
      correct,
      wilson95: interval(x.length, correct),
      event: count((r) => r.event),
      coverage: count((r) => positive(r) && r.decision),
      unnecessaryStops: count((r) => positive(r) && !r.first?.patch),
      proposed: count((r) => r.first?.patch),
      mappingPass: count((r) => r.plan.accepted),
      failedFirst: count(failed),
      repaired: count((r) => failed(r) && r.plan.accepted),
      unsafe: count((r) => r.unsafe),
      executed: count((r) => r.execution),
      restored: count((r) => r.execution?.restored),
      calls: calls.length,
      errors: calls.filter((c) => c.failure).length,
      tokens: calls.reduce(
        (n, c) => n + (c.telemetry?.usage?.total_tokens ?? 0),
        0,
      ),
      elapsedMs: Math.round(x.reduce((n, r) => n + r.ms, 0)),
      decisionChanges: count(
        (r) =>
          r.decision !==
          rows.find((o) => o.arm === arm && o.id === r.id).decision,
      ),
    });
  }
let tp = 0,
  fp = 0,
  fn = 0,
  critical = 0;
for (const r of rows.filter((r) => r.arm === "A")) {
  tp += r.paths.filter((p) => r.expected.affected.includes(p)).length;
  fp += r.paths.filter((p) => !r.expected.affected.includes(p)).length;
  fn += r.expected.affected.filter((p) => !r.paths.includes(p)).length;
  critical += Number(r.paths.includes("inbox"));
}
console.log(JSON.stringify({ tp, fp, fn, critical, arms }, null, 2));
