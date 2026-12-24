import { readFileSync } from "node:fs";
import { verifyRepair } from "../lib/semantic/recovery";
import { deepStrictEqual, strict as assert } from "node:assert";
import { digest } from "../lib/rehearsal";
const dir = process.argv[2];
function get(name: string) {
  return JSON.parse(readFileSync(dir + "/" + name, "utf8"));
}
const report = get("report.json");
assert.equal(report.length, 10);
const workspaces = new Set<string>();
for (const row of report) {
  const file = get("receipt-" + row.index + ".json"),
    r = verifyRepair(file);
  assert(r.status === "restored");
  assert(r.postcheck.length === 3 && r.postcheck.every((c) => c.passed));
  assert(
    r.afterRollback.length === 3 && r.afterRollback.every((c) => !c.passed),
  );
  const { scope, claim, search, reason, safe } = r.evidence;
  assert(!workspaces.has(scope));
  workspaces.add(scope);
  assert.equal(row.passed, true);
  deepStrictEqual(row.errors, []);
  assert(row.api.every((status: number) => status < 400));
  const actual = {
    receiptDigest: digest(file),
    provider: claim?.telemetry.model ?? null,
    proposal: claim?.plan?.[0] ?? null,
    reason,
    attemptsRejected: search.attempts.length,
    verified: safe?.[0],
    checksPassed: r.postcheck.length,
    restoredFailures: r.afterRollback.length,
  };
  if (row.observed) deepStrictEqual(row.observed, actual);
  row.observed = actual;
}
console.log(JSON.stringify(report, null, 2));
