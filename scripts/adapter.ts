import { readFileSync, statSync } from "node:fs";
import { deepStrictEqual } from "node:assert";
import { task, execute, compile } from "../lib/semantic/adapter";
import { inspect } from "../lib/semantic/local";
import { verifyRepair } from "../lib/semantic/recovery";
import { propose } from "../lib/semantic/planner";
import { db } from "../lib/postgres";
import { modelFailure } from "../lib/intelligence";
function read(path: string) {
  if (!path || statSync(path).size > 100000)
    throw Error("Input exceeds 100 KB");
  return JSON.parse(readFileSync(path, "utf8"));
}
async function main() {
  const [cmd, file, mapping, response] = process.argv.slice(2);
  if (cmd === "verify") {
    const r = verifyRepair(read(file));
    console.log("Recomputed", r.status, r.seal);
    return;
  }
  if (!["solve", "suggest", "check"].includes(cmd))
    throw Error(
      "Usage: solve|suggest contract.json, check contract.json mapping.json [response.json], verify evidence.json",
    );
  const b = task.parse(read(file));
  let prior = null;
  if (cmd === "suggest") {
    if (
      process.env.VERCEL ||
      !process.env.DATABASE_URL ||
      process.env.GEMINI_FREE_TIER_CONFIRMED !== "true"
    )
      throw Error(
        "Configure the free local lab before requesting hosted inference.",
      );
    try {
      const a = await propose(b);
      prior = a.plan;
      console.error(
        a.plan
          ? "Gemini proposal received"
          : "No valid suggestion. Using rules.",
        a.telemetry.model,
        a.telemetry.latencyMs,
      );
    } catch (e) {
      console.error(modelFailure(e), "Using rules.");
    } finally {
      await db().end();
    }
  }
  const report = inspect(b, prior);
  if (!report.plan)
    throw Error(
      "No unique mapping. Check contract or add distinguishing examples.",
    );
  if (cmd === "check") {
    const candidate = compile(b, read(mapping));
    deepStrictEqual(candidate, report.plan);
    console.log(
      response
        ? JSON.stringify(execute(b, candidate, read(response)), null, 2)
        : "Mapping matches every example and is unique in this search space.",
    );
  } else console.log(JSON.stringify(report.plan, null, 2));
}
main().catch((e) => {
  console.error(
    e?.name === "ZodError"
      ? "Invalid contract or response. Check paths, output types and limits."
      : e?.name === "AssertionError"
        ? "Mapping disagrees with verified behavior."
        : e instanceof SyntaxError
          ? "Invalid JSON"
          : e.message,
  );
  process.exitCode = 1;
});
