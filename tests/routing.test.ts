import { test } from "node:test";
import assert from "node:assert/strict";
import {
  allocation,
  chooseModel,
  geminiModels,
  quotaContext,
} from "../lib/model-quota";
test("combined hosted allocations stay strictly below owner-confirmed project limits", () => {
  for (const [tier, official] of [
    ["routine", [15, 250000, 500]],
    ["stronger", [5, 250000, 20]],
  ] as const) {
    const groups = allocation[tier];
    for (const [i, max] of official.entries())
      assert.ok(groups.judge[i] + groups.customer[i] + groups.lab[i] < max);
  }
});
test("bulk pins routine inference while targeted review stays in the stronger tier", () => {
  assert.equal(chooseModel("routine"), geminiModels.routine);
  assert.equal(chooseModel("complex"), geminiModels.complex);
  assert.equal(chooseModel("review"), geminiModels.review);
  assert.equal(
    quotaContext.run({ lane: "lab", bulk: true }, () => chooseModel("review")),
    geminiModels.routine,
  );
});
