import {
  mkdtempSync,
  cpSync,
  readFileSync,
  writeFileSync,
  mkdirSync,
} from "node:fs";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
mkdirSync(".private", { recursive: true });
const dir = mkdtempSync(".private/mutants-");
for (const path of [
  "lib",
  "tests/repair.test.ts",
  "evaluation/semantic/cases.json",
  "public/evaluation/ticket-http.json",
  "public/evaluation/asc-hosted.json",
])
  cpSync(path, join(dir, path), { recursive: true });
function run() {
  return spawnSync(
    process.execPath,
    ["--import", "tsx", "--test", join(dir, "tests/repair.test.ts")],
    { encoding: "utf8", timeout: 20000 },
  );
}
const baseline = run();
if (baseline.status !== 0) throw Error(baseline.stdout.slice(0, 800));
const defects = [
  ["recovery", "stale approvals", "version !== p.evidence.version ||", ""],
  ["recovery", "approval mismatch", "action.seal !== p.seal", "false"],
  ["recovery", "workspace mismatch", "p.evidence.scope !== scope", "false"],
  [
    "recovery",
    "edited postcheck",
    "digest(input) !== digest(expected)",
    "false",
  ],
  [
    "recovery",
    "leave candidate installed on undo",
    "active: original,",
    "active: before.active,",
  ],
  ["recovery", "hide outage", "reason = modelFailure(e);", 'reason = "";'],
  [
    "adapter",
    "accept ambiguous sources",
    "accepted: ambiguous.length ? null : plan",
    "accepted: plan",
  ],
  ["adapter", "read inherited paths", "!Object.hasOwn(v, key)", "false"],
  [
    "adapter",
    "use wrong monetary scale",
    "value = x / 100;",
    "value = x / 1000;",
  ],
  ["charge", "award cutoff error", "total >= 60", "total > 60"],
  [
    "local",
    "unsafe same-source export",
    "choices.every((list) => list.length === 1)",
    "true",
  ],
];
const results = [];
for (const [module, defect, from, to] of defects) {
  const file = join(dir, "lib/semantic/" + module + ".ts"),
    clean = readFileSync(file, "utf8");
  if (!clean.includes(from)) throw Error("Stale mutation " + defect);
  writeFileSync(file, clean.replace(from, to));
  const result = run();
  writeFileSync(file, clean);
  const failed = [...result.stdout.matchAll(/not ok \d+ - (.+)/g)].map(
    (m) => m[1],
  );
  const killed =
    result.status === 1 &&
    failed.length > 0 &&
    result.stdout.includes("# tests 6");
  results.push({ module, defect, killed, failed });
}
console.log(JSON.stringify(results, null, 2));
if (results.some((x) => !x.killed)) process.exitCode = 1;
