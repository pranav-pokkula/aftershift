import assert from "node:assert/strict";
import test from "node:test";
import { runEvaluation } from "../lib/evaluation";

test("evaluation reports each labeled assertion once and retains failed adapter outcomes", () => {
  const r = runEvaluation();
  assert.equal(new Set(r.cases.map((c) => c.group + "/" + c.id)).size, r.total);
  assert.equal(
    r.groups.reduce((sum, g) => sum + g.passed, 0),
    r.passed,
  );
  assert.equal(r.rehearsals.runs, r.rehearsals.passed + r.rehearsals.failed);
  const injected = r.cases.find(
    (c) => c.id === "relay-v2-injected-credential-recovery",
  );
  assert.equal(injected?.expected, "false");
  assert.equal(injected?.observed, "false");
  assert.ok(r.impact.truePositive > 0);
});
