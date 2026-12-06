import { createServer } from "node:http";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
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
async function adapter(c: Contract, input: string) {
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
const session = randomUUID();
let base = "";
const server = createServer(async (req, res) => {
  const c = referenceContracts.find((c) => "/" + c.family === req.url);
  if (req.method !== "POST" || !c || req.headers.authorization !== session) {
    res.writeHead(404).end();
    return;
  }
  try {
    let bytes = 0;
    const chunks: Buffer[] = [];
    for await (const chunk of req) {
      bytes += chunk.length;
      if (bytes > 2048) {
        res.writeHead(413).end();
        return;
      }
      chunks.push(chunk);
    }
    const { input } = z
      .strictObject({ input: z.string().max(500) })
      .parse(JSON.parse(Buffer.concat(chunks).toString()));
    const result = await adapter(c, input);
    res
      .writeHead(result.status, {
        "Content-Type": "application/json",
        "X-Model-Backend": result.backend,
        "X-Model-Name": result.model ?? "",
        "X-Model-Transport": result.transport ?? "",
        "X-Model-Usage": Buffer.from(JSON.stringify(result.usage)).toString(
          "base64",
        ),
      })
      .end(JSON.stringify(result.body));
  } catch {
    res.writeHead(400).end(JSON.stringify({ error: "invalid_request" }));
  }
});
async function request(c: Contract, input: string) {
  const start = performance.now();
  const r = await fetch(base + "/" + c.family, {
    method: "POST",
    headers: { "Content-Type": "application/json", authorization: session },
    body: JSON.stringify({ input }),
    signal: AbortSignal.timeout(25000),
    redirect: "error",
  });
  const body = await r.json();
  return {
    backend: r.headers.get("x-model-backend"),
    status: r.status,
    body,
    latencyMs: performance.now() - start,
    model: r.headers.get("x-model-name") || null,
    transport: r.headers.get("x-model-transport"),
    usage: JSON.parse(
      Buffer.from(r.headers.get("x-model-usage")!, "base64").toString(),
    ),
  };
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
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const addr = server.address();
  if (!addr || typeof addr === "string")
    throw Error("Missing loopback address");
  base = "http://127.0.0.1:" + addr.port;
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
    applicationTransport:
      "Loopback HTTP; application status and JSON body measured by a separate HTTP client",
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
    "public/evaluation/provider-migration-lite.json",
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
main()
  .finally(() => server.close())
  .catch(() => {
    console.error("Reference experiment failed.");
    process.exitCode = 1;
  });
