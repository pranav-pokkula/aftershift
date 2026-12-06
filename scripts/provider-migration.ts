import { mkdtempSync, writeFileSync, readFileSync, renameSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { z } from "zod";
import { structured } from "../lib/intelligence";
import {
  referenceContracts,
  verifyExchange,
  type Contract,
} from "../lib/contracts";
import { digest } from "../lib/rehearsal";

const schemas = {
  classification: z.strictObject({
    route: z.enum(["billing", "access", "general"]),
  }),
  extraction: z.strictObject({
    service: z.string(),
    effectiveDate: z.string().nullable(),
  }),
  http: z.strictObject({ accepted: z.boolean() }),
};
const instructions = {
  classification: "Route the support message to billing, access, or general.",
  extraction:
    "Extract the service name and exact ISO effective date. Use null when no date was specified.",
  http: "Accept a nonempty service request by returning accepted true.",
};
type Backend = "qwen" | "gemini";
const dir = mkdtempSync(join(tmpdir(), "aftershift-reference-"));
const config = join(dir, "backend.json");
function apply(backend: Backend) {
  writeFileSync(config + ".next", JSON.stringify({ backend }));
  renameSync(config + ".next", config);
}
async function request(c: Contract, input: string) {
  const backend: Backend = JSON.parse(readFileSync(config, "utf8")).backend;
  const start = performance.now();
  if (!input.trim())
    return {
      backend,
      status: 400,
      body: { error: "empty_input" },
      latencyMs: performance.now() - start,
      transport: "application validation",
      usage: null,
    };
  try {
    const { output, telemetry } = await structured(
      instructions[c.family],
      { input },
      schemas[c.family] as z.ZodType<unknown>,
      backend,
    );
    return {
      backend,
      status: 200,
      body: output,
      latencyMs: performance.now() - start,
      transport: telemetry.transport,
      usage: telemetry.usage,
      model: telemetry.model,
    };
  } catch (e) {
    return {
      backend,
      status: 503,
      body: { error: "provider_unavailable" },
      latencyMs: performance.now() - start,
      transport: "adapter error",
      usage: null,
      reason:
        e instanceof Error &&
        /^Model service returned HTTP [\w (),.-]+$/.test(e.message)
          ? e.message
          : "timeout or invalid response",
    };
  }
}
async function suite() {
  const rows = [];
  for (const c of referenceContracts)
    for (const [i, row] of c.cases.entries()) {
      const observed = await request(c, row.input);
      rows.push({
        family: c.family,
        case: i,
        observed,
        checks: verifyExchange(c, i, observed),
      });
    }
  return rows;
}
async function main() {
  if (process.env.VERCEL || process.env.GEMINI_FREE_TIER_CONFIRMED !== "true")
    throw Error("Isolated free-tier experiment required.");
  apply("qwen");
  const original = readFileSync(config, "utf8");
  const initial = await suite();
  apply("gemini");
  let migrated;
  try {
    migrated = await suite();
  } finally {
    apply("qwen");
  }
  const restored = await request(
    referenceContracts[0],
    referenceContracts[0].cases[0].input,
  );
  const report = {
    observedAt: new Date().toISOString(),
    contractDigest: digest(referenceContracts),
    initial,
    migrated,
    rollback: {
      sameConfiguration: readFileSync(config, "utf8") === original,
      observed: restored,
      checks: verifyExchange(referenceContracts[0], 0, restored),
    },
  };
  writeFileSync(
    "public/evaluation/provider-migration.json",
    JSON.stringify(report, null, 2) + "\n",
  );
  console.log(
    "Passing",
    initial.filter((r) => r.checks.passed).length,
    migrated.filter((r) => r.checks.passed).length,
    "restored",
    report.rollback.checks.passed,
  );
}
main().catch(() => {
  console.error("Reference experiment failed.");
  process.exitCode = 1;
});
