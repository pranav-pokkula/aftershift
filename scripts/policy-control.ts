// Exploratory negative control. Keep the positions of roles within each proposal,
// but give each task a different task's prior and keep its own reference labels.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import cases from "../evaluation/policy/cases.json";
import { brief, encode, seed, split, survivors } from "../lib/policy/search";
const data = readFileSync("public/evaluation/policy.jsonl", "utf8")
  .trim()
  .split("\n")
  .map((line) => JSON.parse(line));
for (const trial of [1, 2]) {
  const tasks = cases
    .filter((c) => c.supported)
    .map((c) => {
      const b = brief.parse({
        domain: c.domain,
        policy: c.policy,
        facts: c.facts,
      });
      const row = data.find((r) => r.id === c.id && r.trial === trial);
      const prior = row.model?.plan ? encode(b, row.model.plan) : null;
      return {
        target: encode(b, c),
        prior,
        observed: row.semantic.steps.length,
      };
    });
  const totals = tasks.map((_, offset) =>
    tasks.reduce((sum, t, i) => {
      const { prior } = tasks[(i + offset) % tasks.length];
      let pool = survivors(
        seed.map((mask) => ({ mask, allow: t.target.answers[mask] })),
      );
      let count = 0;
      while (pool.length > 1) {
        const mask = split(
          pool,
          prior && pool.includes(prior) ? prior : undefined,
        );
        pool = pool.filter((c) => c.answers[mask] === t.target.answers[mask]);
        count++;
      }
      assert.equal(pool[0], t.target);
      if (offset === 0) assert.equal(count, t.observed);
      return sum + count;
    }, 0),
  );
  console.log({ trial, matched: totals.shift(), shifted: totals });
}
