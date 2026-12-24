// Supplementary comparison on reused inputs. No customer or repository data.
import { existsSync, writeFileSync } from "node:fs";
import { brief, synthesize } from "../lib/compiler/tickets";
import { replay } from "../lib/compiler/certificate";
import { digest } from "../lib/rehearsal";
import { advise } from "../lib/compiler/model";
import { fixture } from "./asc-fixture";
import { search } from "../lib/compiler/engine";
import inputs from "../evaluation/ascension/inputs.json";
import { quotaContext } from "../lib/model-quota";
import { db } from "../lib/postgres";
async function run() {
  const out = process.argv[2] ?? ".private/asc-hosted.json";
  if (
    existsSync(out) ||
    process.env.GEMINI_FREE_TIER_CONFIRMED !== "true" ||
    process.env.GEMINI_MODEL !== "gemini-3.5-flash-lite" ||
    process.env.VERCEL
  )
    throw Error("Requires existing confirmed free local lab");
  let n = 0;
  async function ask(...args: Parameters<typeof advise>) {
    if (++n > 21) throw Error("Lab bound");
    if (n > 1) await new Promise((r) => setTimeout(r, 10500));
    return advise(args[0], args[1], "gemini");
  }
  const records: unknown[] = [];
  const save = (r: unknown) => {
    records.push(r);
    writeFileSync(out, JSON.stringify(records, null, 2) + "\n");
  };
  const repair = await synthesize(replay, async (p, f) => {
    const answer = await ask(brief, { patch: p, failure: f });
    save({ type: "repair", inputHash: digest([brief, p, f]), ...answer });
    return answer.decision.patch;
  });
  console.log(repair.planner);
  for (const b of inputs) {
    const { truth, check, approve } = fixture(b);
    const first = await ask(b),
      calls = [first];
    const plan = await search(b, first.decision.patch, check, async (p, f) => {
      const answer = await ask(b, { patch: p, failure: f });
      calls.push(answer);
      return answer.decision.patch;
    });
    const execution = plan.accepted ? await approve(plan.accepted) : null;
    save({
      id: b.id,
      calls,
      plan,
      execution,
      event: first.decision.event === truth.event,
      correct: !!execution === !!truth.expected,
    });
    console.log(b.id, !!execution === !!truth.expected);
  }
}
quotaContext
  .run({ lane: "lab", bulk: true }, run)
  .catch((e) => {
    console.error(e instanceof Error ? e.name : "error");
    process.exitCode = 1;
  })
  .finally(() => db().end());
