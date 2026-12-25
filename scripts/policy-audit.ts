import { readFileSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import assert from "node:assert/strict";
import cases from "../evaluation/policy/cases.json";
import { digest } from "../lib/rehearsal";
import { prompt } from "../lib/policy/model";
import {
  brief,
  encode,
  investigate,
  masks,
  seed,
  universe,
} from "../lib/policy/search";
for (const file of ["freeze", "cases", "records"])
  execFileSync("shasum", [
    "-a",
    "256",
    "-c",
    "evaluation/policy/" + file + ".sha256",
  ]);
const rows = readFileSync("public/evaluation/policy.jsonl", "utf8")
  .trim()
  .split("\n")
  .map((s) => JSON.parse(s));
assert.equal(rows.length, 40);
assert.equal(new Set(universe.map((c) => c.answers.join())).size, 2740);
const profiles = [];
for (const [i, row] of rows.entries()) {
  const c = cases[i % 20],
    b = brief.parse({ domain: c.domain, policy: c.policy, facts: c.facts });
  assert.equal(row.trial, 1 + Math.floor(i / 20));
  assert.equal(row.input, digest(c));
  assert.equal(row.id, c.id);
  const model = row.model;
  if (model) {
    assert.equal(model.hash, digest([prompt, b]));
    const { supported, ...r } = model.output;
    let valid = true;
    if (supported)
      try {
        encode(b, r);
      } catch {
        valid = false;
      }
    else
      valid = !(r.required.length + r.exceptions.length + r.forbidden.length);
    assert.equal(model.invalid, !valid);
    assert.deepEqual(model.plan, valid && supported ? r : null);
    assert.equal(model.telemetry.mode, "live");
  } else assert(row.error);
  if (!c.supported) {
    assert.equal(row.abstention, !!model && !model.invalid && !model.plan);
    continue;
  }
  // Independent named-set semantics for the reference labels.
  function answer(mask: number) {
    const yes = (name: string) =>
      !!(mask & (1 << b.facts.findIndex((f) => f.key === name)));
    return (
      c.exceptions.some(yes) ||
      (c.required.every(yes) && !c.forbidden.some(yes))
    );
  }
  const target = encode(b, c);
  assert.deepEqual(masks.map(answer), target.answers);
  const initial = seed.map((mask) => ({ mask, allow: answer(mask) }));
  assert.deepEqual(row.initial, initial);
  for (const mode of ["balanced", "lexical", "semantic"] as const) {
    const run = investigate(
      b,
      initial,
      answer,
      mode,
      mode === "semantic" ? (model?.plan ?? null) : null,
    );
    assert(run.rule);
    assert.equal(encode(b, run.rule), target);
    const test = run.first ? encode(b, run.first) : null;
    const unseen = masks.filter(
      (m) => !seed.includes(m) && test?.answers[m] === answer(m),
    ).length;
    assert.deepEqual(row[mode], { ...run, exact: test === target, unseen });
  }
  profiles.push({
    id: c.id,
    domain: b.domain,
    policy: b.policy,
    trial: row.trial,
    error:
      row.error ??
      (model?.invalid ? "Invalid response" : !model?.plan ? "Declined" : null),
    initial: row.balanced.start,
    balanced: row.balanced.steps.length,
    lexical: row.lexical.steps.length,
    semantic: row.semantic.steps.length,
    exact: row.semantic.exact,
  });
}
const file = "evaluation/policy/comparison.json";
if (process.argv.includes("--write"))
  writeFileSync(file, JSON.stringify(profiles, null, 2) + "\n");
else assert.deepEqual(profiles, JSON.parse(readFileSync(file, "utf8")));
for (const trial of [1, 2]) {
  const all = rows.filter((r) => r.trial === trial);
  const t = all.filter((x) => x.balanced);
  assert.equal(t.length, 18);
  console.log(
    "trial",
    trial,
    "unsupported abstentions",
    all.filter((x) => x.abstention).length,
    "errors",
    all.filter((x) => x.error).map((x) => [x.id, x.error]),
    "successful response tokens",
    all.reduce(
      (n, x) => n + (x.model?.telemetry.usage.totalTokenCount ?? 0),
      0,
    ),
  );
  for (const a of ["balanced", "lexical", "semantic"]) {
    const sorted = t.map((x) => x[a].steps.length).sort((a, b) => a - b);
    const wins = t.filter(
        (x) => x[a].steps.length > x.semantic.steps.length,
      ).length,
      losses = t.filter(
        (x) => x[a].steps.length < x.semantic.steps.length,
      ).length;
    const n = wins + losses;
    let k = 1,
      total = 1;
    for (let i = 1; i <= Math.min(wins, losses); i++) {
      k *= (n - i + 1) / i;
      total += k;
    }
    console.log(
      a,
      JSON.stringify({
        labels: sorted.reduce((n, x) => n + x, 0),
        median: (sorted[8] + sorted[9]) / 2,
        withinEight: sorted.filter((x) => x <= 8).length,
        exact: t.filter((r) => r[a].exact).length,
        unseen: t.reduce((n, x) => n + x[a].unseen, 0),
        wins,
        losses,
        ties: t.length - n,
        p: Math.min(1, (2 * total) / 2 ** n),
      }),
    );
  }
}
