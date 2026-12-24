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
  "tests/compiler.test.ts",
  "public/evaluation/ticket-http.json",
  "public/evaluation/asc-hosted.json",
])
  cpSync(path, join(dir, path), { recursive: true });
function run() {
  return spawnSync(
    process.execPath,
    ["--import", "tsx", "--test", join(dir, "tests/compiler.test.ts")],
    { encoding: "utf8", timeout: 20000 },
  );
}
const baseline = run();
if (baseline.status !== 0) throw Error(baseline.stdout.slice(0, 800));
const defects = [
  ["gate", "stale approval", "version !== expectedVersion ||", ""],
  ["gate", "seal bypass", "|| seal !== digest(evidence)", ""],
  ["gate", "omit compensation", "await put(before);", ""],
  ["gate", "ignore final check", "if (!(await check()))", "if (false)"],
  ["portfolio", "ignore shared quota", "usage.get(p.id)! > p.quota ||", ""],
  ["portfolio", "ignore global budget", "|| cost > budget", ""],
  ["engine", "permit foreign auth", "||\n    p.auth !== b.auth", ""],
  [
    "engine",
    "accept failed candidate",
    "if (!failure) return",
    "if (true) return",
  ],
  ["engine", "drop retry", "reply.status === 429", "reply.status === 430"],
  ["certificate", "skip independent checks", "[2, 3]", "[]"],
  [
    "certificate",
    "ignore certificate edits",
    "if (digest(raw) !== digest(expected))",
    "if (false)",
  ],
  ["certificate", "skip rollback", "c.active = initial;", ""],
];
const results = [];
for (const [module, defect, from, to] of defects) {
  const file = join(dir, "lib/compiler/" + module + ".ts"),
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
    result.stdout.includes("# tests 5");
  results.push({ module, defect, killed, failed });
}
console.log(JSON.stringify(results, null, 2));
if (results.some((x) => !x.killed)) process.exitCode = 1;
