import test from "node:test";
import assert from "node:assert/strict";
import { brief, encode, seed, survivors, universe } from "../lib/policy/search";
import {
  discover,
  policyHash,
  reference,
  switchPolicy,
  verifyAudit,
  type Suggestion,
} from "../lib/policy/session";
import { legacy, rewards } from "../lib/policy/demo";
import { advance, fresh, command } from "../lib/workflow";
function fixture(wrong = false): Suggestion {
  const plan = { ...legacy, forbidden: wrong ? [] : ["refunded"] };
  return {
    hash: policyHash,
    plan,
    invalid: false,
    output: { supported: true, ...plan },
    telemetry: {
      mode: "live",
      model: "test",
      usage: null,
      validation: "fixture",
      latencyMs: 0,
    },
  };
}
test("four passing order examples hide a missing refund condition", () => {
  const before = encode(rewards, legacy);
  assert.equal(new Set(universe.map((c) => c.answers.join())).size, 2740);
  assert.equal(
    survivors(seed.map((mask) => ({ mask, allow: reference(mask) }))).length,
    759,
  );
  for (const m of seed) assert.equal(before.answers[m], reference(m));
  assert(before.answers[7] && !reference(7) && reference(39));
  assert.throws(() =>
    brief.parse({
      ...rewards,
      facts: rewards.facts.map(() => rewards.facts[1]),
    }),
  );
  assert.throws(() => encode(rewards, { ...legacy, forbidden: ["member"] }));
});
test("live proposal prioritizes questions, a wrong guess cannot supply answers", async () => {
  const live = await discover(
    "a",
    1,
    64,
    true,
    undefined,
    undefined,
    async () => fixture(),
  );
  assert.equal(live.data.steps.length, 4);
  assert.equal(live.data.baseline.length, 9);
  assert.deepEqual(live.data.before, [7, 15, 23, 31]);
  for (const wrong of [true, false]) {
    const result = await discover(
      "a",
      1,
      64,
      true,
      fixture(wrong),
      undefined,
      async () => {
        throw Error("cache miss");
      },
    );
    assert.equal(result.data.source, "cached");
    assert.deepEqual(result.data.safe, live.data.safe);
    const samples = result.data.initial.slice();
    for (const t of result.data.steps) {
      assert(t.before > t.after);
      assert.equal(t.allow, reference(t.mask));
      samples.push(t);
      assert.equal(survivors(samples).length, t.after);
    }
  }
});
test("insufficient evidence, expired approvals, cross-session and edits fail closed", async () => {
  const blocked = await discover("a", 2, 1, true, fixture());
  assert(!blocked.data.safe);
  assert.throws(() =>
    switchPolicy(blocked, "a", 2, {
      type: "activatePolicy",
      seal: blocked.seal,
    }),
  );
  const ready = await discover("a", 3, 64, false);
  const cmd = { type: "activatePolicy" as const, seal: ready.seal };
  assert.throws(() => switchPolicy(ready, "b", 3, cmd));
  assert.throws(() => switchPolicy(ready, "a", 4, cmd));
  assert.throws(() => switchPolicy(ready, "a", 3, { ...cmd, seal: "wrong" }));
  const applied = switchPolicy(ready, "a", 3, cmd);
  assert.deepEqual(applied.mismatches, []);
  assert.throws(() => verifyAudit({ ...applied, active: legacy }));
  const undo = switchPolicy(applied, "a", 4, { type: "restorePolicy" });
  assert.deepEqual(undo.mismatches, [7, 15, 23, 31]);
  undo.data.steps[0].allow = !undo.data.steps[0].allow;
  assert.throws(() => verifyAudit(undo));
});
test("only a matching cached request is reused and a denied request is labeled", async () => {
  const request = { type: "discoverPolicy" as const, live: true, budget: 64 };
  const old = { ...fresh("demo"), savedPolicy: { ...fixture(), hash: "old" } };
  const { state } = await advance(old, request, 0, "Busy.");
  assert.equal(state.policy?.data.source, "rules");
  assert.equal(state.policy?.data.reason, "Busy.");
  assert(!command.safeParse({ ...request, rule: legacy }).success);
  await assert.rejects(advance(fresh("customer"), request, 0));
  const a = await advance({ ...state, savedPolicy: fixture() }, request, 1);
  assert.equal(a.state.policy?.data.source, "cached");
  const b = await advance(
    a.state,
    { type: "activatePolicy", seal: a.state.policy!.seal },
    2,
  );
  await assert.rejects(advance(b.state, { type: "reset" }, 3));
  await assert.rejects(advance(b.state, request, 3));
  const c = await advance(b.state, { type: "restorePolicy" }, 3);
  assert.equal(c.state.policy?.phase, "restored");
});
