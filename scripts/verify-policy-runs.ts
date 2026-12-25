import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { verifyAudit } from "../lib/policy/session";

const dir = process.argv[2] ?? "public/evaluation/endgame";
const read = (name: string) =>
  JSON.parse(readFileSync(dir + "/" + name + ".json", "utf8"));
const rows = read("report");
assert.equal(rows.length, 10);
const scopes = new Set<string>();
const sources: string[] = [];
const preview: number[] = [],
  journeys: number[] = [];
let blocked = 0,
  fresh = 0;
for (const [i, row] of rows.entries()) {
  assert.equal(i, row.index);
  assert(
    row.passed &&
      row.api.length &&
      row.api.every((s: number) => s >= 200 && s < 400),
  );
  assert.deepEqual(row.errors, []);
  const initial = verifyAudit(read("initial-" + i)),
    restored = verifyAudit(read("restored-" + i));
  assert.equal(initial.phase, "review");
  assert.equal(initial.data.remaining, 1);
  assert.deepEqual(initial.data.failures, []);
  assert.equal(row.questions, initial.data.steps.length);
  assert.equal(restored.phase, "restored");
  assert.equal(restored.data.scope, initial.data.scope);
  assert.deepEqual(restored.mismatches, [7, 15, 23, 31]);
  assert.deepEqual(read("tests-" + i), {
    brief: restored.data.brief,
    rule: restored.data.safe,
    examples: restored.data.tests,
  });
  scopes.add(initial.data.scope);
  sources.push(initial.data.source);
  if (i % 2 === 0) {
    assert(row.blocked.includes("withheld"));
    assert(restored.data.version > initial.data.version);
    if (initial.data.source === "live")
      assert.equal(restored.data.source, "cached");
    blocked++;
  } else assert.equal(initial.seal, restored.seal);
  if (i === 0) assert.equal(row.extraCycles, 4);
  if (i === 9 && row.liveRequested) {
    let version = restored.data.version;
    for (const prefix of ["fresh0-", "fresh1-"]) {
      const other = verifyAudit(read(prefix + i));
      assert.equal(other.phase, "review");
      assert.equal(other.data.scope, initial.data.scope);
      assert(other.data.version > version);
      version = other.data.version;
      assert.equal(other.data.source, "live");
      assert.deepEqual(other.data.failures, []);
      fresh++;
    }
  }
  preview.push(row.previewMs);
  journeys.push(row.rollbackMs);
}
assert.equal(scopes.size, 10);
const median = (a: number[]) => {
  a.sort((x, y) => x - y);
  return (a[4] + a[5]) / 2;
};
console.log({
  sessions: scopes.size,
  sources,
  blocked,
  fresh,
  medianPreviewMs: median(preview),
  medianJourneyMs: median(journeys),
});
