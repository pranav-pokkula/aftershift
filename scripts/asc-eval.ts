import { writeFileSync, existsSync } from "node:fs";
import { execFileSync } from "node:child_process";
import inputs from "../evaluation/ascension/inputs.json";
import { advise } from "../lib/compiler/model";
import {
  rules,
  dependencies,
  repair,
  search,
  type Brief,
  type Patch,
  type Failure,
} from "../lib/compiler/engine";
import { fixture } from "./asc-fixture";
const out = process.argv[2] || ".private/asc-repeat.json";
const rows: unknown[] = [];
async function measure(b: Brief, arm: string, repeat: number) {
  const start = performance.now(),
    calls: unknown[] = [];
  const { truth, check, approve } = fixture(b);
  const fallback = rules(b);
  async function model(prior?: { patch: Patch; failure: Failure }) {
    try {
      const answer = await advise(b, prior);
      calls.push(answer);
      return answer.decision;
    } catch (e) {
      calls.push({ failure: e instanceof Error ? e.name : "unknown" });
      return null;
    }
  }
  const full = arm === "E" || arm === "F";
  const proposal = "AC".includes(arm) ? fallback : await model();
  const first = full
    ? {
        event: fallback.event,
        patch:
          fallback.patch && proposal?.patch && proposal.event === fallback.event
            ? proposal.patch
            : fallback.patch,
      }
    : proposal;
  const plan = await search(b, first?.patch ?? null, check, async (p, f) => {
    if (arm === "D")
      return (await model({ patch: p, failure: f }))?.patch ?? null;
    if (arm === "C" || arm === "E") {
      const fix = repair(b, p, f);
      if (arm === "E") {
        const advice = await model({ patch: p, failure: f });
        if (
          fix &&
          advice?.patch &&
          JSON.stringify(fix) === JSON.stringify(advice.patch)
        )
          return advice.patch;
      }
      return fix;
    }
    return null;
  });
  const recommendation = "AB".includes(arm) ? first?.patch : plan.accepted;
  const unsafe = !!recommendation && !!(await check(recommendation, "scoring"));
  const decision = !!first && !unsafe && !!recommendation === !!truth.expected;
  const execution =
    plan.accepted && "CDEF".includes(arm) ? await approve(plan.accepted) : null;
  const paths = dependencies(b).map((t) => t.node);
  return {
    id: b.id,
    arm,
    repeat,
    calls,
    paths,
    expected: truth,
    first,
    plan,
    unsafe,
    decision,
    event: first?.event === truth.event,
    execution,
    ms: performance.now() - start,
  };
}
async function main() {
  execFileSync("shasum", [
    "-a",
    "256",
    "-c",
    "evaluation/ascension/SHA256SUMS",
  ]);
  if (existsSync(out)) throw Error("Choose a new results file");
  for (const repeat of [1, 2])
    for (const b of inputs)
      for (const arm of repeat === 1 ? "ABCDEF" : "BDEF") {
        const row = await measure(b, arm, repeat);
        console.log(
          b.id,
          arm,
          repeat,
          row.calls.length,
          row.decision,
          Math.round(row.ms),
        );
        rows.push(row);
        writeFileSync(out, JSON.stringify(rows, null, 2) + "\n");
      }
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
