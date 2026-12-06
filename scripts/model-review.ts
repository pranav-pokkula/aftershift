import { writeFileSync } from "node:fs";
import { geminiModels, quotaContext } from "../lib/model-quota";
import { interpret } from "../lib/intelligence";
import { portfolio } from "../lib/fixtures";
async function main() {
  if (process.env.VERCEL || process.env.AFTERSHIFT_LOCAL_MODEL === "true")
    throw Error("Isolated hosted review required.");
  const notice =
    "Aster Route v1 retires on 2028-02-01 if the migration completes. A second bulletin lists retirement on 2028-02-10.";
  const observations = [];
  for (const model of [geminiModels.complex, geminiModels.review]) {
    const started = performance.now();
    try {
      const { facts, telemetry } = await quotaContext.run(
        { lane: "lab", target: model },
        () => interpret(notice, portfolio(), true),
      );
      observations.push({
        model,
        facts,
        telemetry,
        approvalEligible: facts.ambiguities.length === 0,
      });
    } catch (e) {
      observations.push({
        model,
        error:
          e instanceof Error &&
          /^(Model service returned HTTP|Model minute allocation|Model daily allocation)/.test(
            e.message,
          )
            ? e.message
            : e instanceof Error
              ? e.name
              : "Unavailable",
        latencyMs: performance.now() - started,
      });
    }
  }
  writeFileSync(
    "public/evaluation/model-review.json",
    JSON.stringify({ notice, observations }, null, 2) + "\n",
  );
  console.log(
    observations.map((r) => [
      r.model,
      r.telemetry?.mode ?? r.error,
      r.telemetry?.latencyMs ?? r.latencyMs,
      r.approvalEligible,
    ]),
  );
}
main().catch((e) => {
  console.error(
    e instanceof Error &&
      /^Model service returned HTTP [\w (),.-]+$/.test(e.message)
      ? e.message
      : "Review unavailable",
  );
  process.exitCode = 1;
});
