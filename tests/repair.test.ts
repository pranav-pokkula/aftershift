import { test } from "node:test";
import assert from "node:assert/strict";
import { advance, fresh, command } from "../lib/workflow";
import {
  prepareRepair,
  verifyRepair,
  transition,
} from "../lib/semantic/recovery";
import { sample, original, charge, consumers } from "../lib/semantic/charge";
import {
  task,
  execute,
  rehearse,
  compile,
  witness,
} from "../lib/semantic/adapter";
import { inspect } from "../lib/semantic/local";
import { context, instruction } from "../lib/semantic/planner";
import { digest } from "../lib/rehearsal";
import cases from "../evaluation/semantic/cases.json";
const right = [{ ...original[0], path: "amount_captured" }];
test("full payment approvals are refused until the distinguishing payment is added", async () => {
  const weak = await prepareRepair(2, "demo", true, false);
  assert.equal(weak.evidence.safe, null);
  assert.equal(weak.evidence.search.accepted, null);
  assert.deepEqual(weak.evidence.search.ambiguous, ["total"]);
  assert.throws(() =>
    transition(weak, "demo", 2, { type: "installRepair", seal: weak.seal }),
  );
  assert.deepEqual(witness(sample), { rows: [2], possible: 15, excluded: 14 });
  assert.deepEqual(rehearse(sample, original).accepted, right);
  assert.equal(rehearse(sample, original).attempts[0].row, 2);
  assert.deepEqual(consumers(right, charge(8000, 5999)), {
    receipt: "59.99",
    perk: false,
  });
  assert.deepEqual(consumers(right, charge(8000, 6000)), {
    receipt: "60.00",
    perk: true,
  });
});
test("approval binds workspace, input, mapping, version and observations, restore preserves the outage", async () => {
  const p = await prepareRepair(2, "demo", false, false);
  const action = { type: "installRepair" as const, seal: p.seal };
  assert.throws(() => transition(p, "other", 2, action));
  assert.throws(() => transition(p, "demo", 3, action));
  assert.throws(() =>
    transition(p, "demo", 2, { ...action, seal: "x".repeat(64) }),
  );
  const active = transition(p, "demo", 2, action);
  assert.equal(active.status, "applied");
  if (active.status !== "applied") throw Error();
  assert(active.postcheck.every((x) => x.passed));
  const clone = structuredClone(active);
  clone.postcheck[0].actual.perk = true;
  assert.throws(() => verifyRepair(clone));
  const old = transition(active, "demo", 3, { type: "undoRepair" });
  assert.equal(old.status, "restored");
  if (old.status !== "restored") throw Error();
  assert.deepEqual(old.active, original);
  assert(old.afterRollback.every((x) => !x.passed));
  assert.throws(() => transition(old, "demo", 4, { type: "undoRepair" }));
});
test("API disallows user supplied claims, active resets, customer writes and cross-version approval", async () => {
  const c = { type: "repair" as const, live: false, limited: false };
  assert(!command.safeParse({ ...c, plan: right }).success);
  await assert.rejects(advance(fresh("customer"), c, 0));
  const { state } = await advance(fresh("demo"), c, 0);
  const install = { type: "installRepair" as const, seal: state.repair!.seal };
  await assert.rejects(advance(state, install, 2));
  const a = await advance(state, install, 1);
  for (const req of [
    c,
    { type: "reset" as const },
    { type: "scenario" as const, id: "quota" as const },
  ])
    await assert.rejects(advance(a.state, req, 2));
  const b = await advance(a.state, { type: "undoRepair" }, 2);
  assert.equal(b.state.repair?.status, "restored");
});
test("wrong model plan is revised, outages and malformed responses are visible", async () => {
  const data = context(sample);
  assert(!("examples" in data));
  const wrong = await prepareRepair(
    1,
    "demo",
    false,
    true,
    undefined,
    async () => ({
      plan: original,
      invalid: false,
      requestHash: digest([instruction, data]),
      telemetry: {
        model: "fixture",
        mode: "live",
        latencyMs: 7,
        usage: null,
        validation: "fixture",
      },
    }),
  );
  assert.deepEqual(wrong.evidence.safe, right);
  assert.equal(wrong.evidence.search.attempts.length, 1);
  for (const e of [
    new SyntaxError(),
    new DOMException("timeout", "TimeoutError"),
    Error("Model service returned HTTP 429."),
  ]) {
    const fallback = await prepareRepair(
      1,
      "demo",
      false,
      true,
      undefined,
      async () => {
        throw e;
      },
    );
    assert(fallback.evidence.reason && !fallback.evidence.claim);
    assert.deepEqual(fallback.evidence.safe, right);
  }
  const limit = await prepareRepair(1, "demo", false, true, "Budget reached.");
  assert.equal(limit.evidence.reason, "Budget reached.");
});
test("numeric drift, foreign paths and ambiguous transforms fail closed", () => {
  for (const path of [
    "constructor",
    "x.prototype",
    "__proto__",
    "a..b",
    "a[0]",
  ]) {
    assert.throws(() => compile(sample, [{ ...right[0], path }]));
  }
  assert.throws(() => execute(sample, right, { amount_captured: "4200" }));
  assert.throws(() =>
    execute(sample, right, Object.create({ amount_captured: 4200 })),
  );
  assert.throws(() =>
    execute(sample, [{ ...right[0], op: "secondsToMs" }], {
      amount_captured: Number.MAX_VALUE,
    }),
  );
  const zero = sample.examples.map(() => ({
    body: { amount_captured: 0 },
    expected: { total: 0 },
  }));
  assert.equal(
    inspect({ ...sample, fields: [sample.fields[1]], examples: zero }).plan,
    null,
  );
});
test("frozen challenges reproduce feasibility, user export requires unique operations", () => {
  const all = cases.map((raw) => task.parse(raw));
  for (const b of all) {
    const x = inspect(b);
    assert.equal(!!x.choices.length, b.examples[0].expected !== null);
    if (x.plan)
      for (const e of b.examples)
        assert.deepEqual(execute(b, x.plan, e.body), e.expected);
  }
});
