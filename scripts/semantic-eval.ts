import { readFileSync, existsSync, appendFileSync } from "node:fs";
import {
  task,
  publicSpec,
  lexical,
  rank,
  options,
  rehearse,
  testPlan,
  witness,
  matches,
  type Task,
  type Plan,
} from "../lib/semantic/adapter";
import { propose } from "../lib/semantic/planner";
import { quotaContext } from "../lib/model-quota";
import { db } from "../lib/postgres";
import { digest } from "../lib/rehearsal";
import { z } from "zod";
const input = process.argv[2],
  out = process.argv[3];
function pass(b: Task, p: Plan | null) {
  return !!p && testPlan(b, p).every((x) => x.passed);
}
function metric(b: Task, p: Plan | null, invalid = false) {
  const checks = testPlan(b, p);
  return {
    plan: p,
    valid: pass(b, p),
    correct: !invalid && (p ? pass(b, p) : b.examples[0].expected === null),
    passes: p ? checks.filter((c) => c.passed).length : 0,
    wrongKeys: checks.map((c) => c.failed),
  };
}
function exact(b: Task) {
  return b.targets.map((t) =>
    options(b, t).filter((m) => b.examples.every((e) => matches(m, e))),
  );
}
function fieldBudget(b: Task, p: Plan | null) {
  return b.targets.reduce((sum, t, i) => {
    const opts = rank(b, t);
    const selected = p?.[i];
    if (selected)
      opts.sort(
        (a, c) =>
          Number(c.op === selected.op && c.path === selected.path) -
          Number(a.op === selected.op && a.path === selected.path),
      );
    const index = opts.findIndex((m) => b.examples.every((e) => matches(m, e)));
    return sum + (index < 0 ? opts.length : index + 1);
  }, 0);
}
async function run() {
  if (!input || !out || existsSync(out))
    throw Error("Specify challenge and new JSONL output");
  const corpus = z
    .array(task)
    .min(1)
    .max(16)
    .parse(JSON.parse(readFileSync(input, "utf8")));
  if (
    process.env.GEMINI_FREE_TIER_CONFIRMED !== "true" ||
    process.env.GEMINI_MODEL !== "gemini-3.5-flash-lite" ||
    process.env.VERCEL
  )
    throw Error("Requires pre-confirmed free lab");
  let calls = 0;
  async function ask(b: Task, prior?: { plan: Plan; failed: string[] }) {
    if (++calls > 64) throw Error("Call bound");
    try {
      return await propose(b, prior);
    } catch (e) {
      return {
        plan: null,
        invalid: true,
        error: e instanceof Error ? e.name : "unknown",
      };
    }
  }
  for (const repeat of [1, 2])
    for (const b of corpus) {
      const x = publicSpec(b),
        started = performance.now();
      const base = lexical(x);
      const deterministic = rehearse(b, null);
      const first = await ask(b);
      const failed = first.plan
        ? testPlan(b, first.plan).find((r) => !r.passed)?.failed
        : null;
      const second =
        failed && first.plan
          ? await ask(b, { plan: first.plan, failed })
          : null;
      const generic = second ?? first;
      const combined = rehearse(b, first.plan);
      const oracle = exact(b),
        feasible = oracle.every((x) => x.length > 0);
      const row = {
        id: b.id,
        repeat,
        inputHash: digest(b),
        feasible,
        oracleSizes: oracle.map((x) => x.length),
        negative: b.examples[0].expected === null,
        first,
        second,
        static: metric(b, base),
        model: metric(b, first.plan, first.invalid),
        tools: metric(b, generic.plan, generic.invalid),
        rules: metric(b, deterministic.accepted),
        full: metric(b, combined.accepted),
        witness: witness(b),
        deterministic,
        combined,
        fieldChecks: {
          lexical: fieldBudget(b, null),
          model: fieldBudget(b, first.plan),
        },
        elapsedMs: Math.round(performance.now() - started),
      };
      appendFileSync(out, JSON.stringify(row) + "\n");
      console.log("Completed", repeat, corpus.indexOf(b) + 1, "calls", calls);
    }
}
quotaContext
  .run({ lane: "lab", bulk: true }, run)
  .catch((e) => {
    console.error(
      e instanceof z.ZodError ? e.issues.map((i) => [i.path, i.code]) : e.name,
    );
    process.exitCode = 1;
  })
  .finally(() => db().end());
