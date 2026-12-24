import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import {
  mkdtempSync,
  readFileSync,
  writeFileSync,
  renameSync,
  existsSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import assert from "node:assert/strict";
import {
  brief,
  examples,
  contract,
  paths,
  initial,
  isLegacy,
  model,
  ticket,
  synthesize,
  payload,
  verify,
  type Config,
  type Call,
} from "../lib/compiler/tickets";
import { advise } from "../lib/compiler/model";
import { digest } from "../lib/rehearsal";
import { authorize, reversible } from "../lib/compiler/gate";
const destination = process.argv[2] || ".private/ticket-run.json";
const file = join(mkdtempSync(join(tmpdir(), "as-tickets-")), "active.json");
const read = (): Config => JSON.parse(readFileSync(file, "utf8"));
async function install(config: Config) {
  writeFileSync(file + ".next", JSON.stringify(config));
  renameSync(file + ".next", file);
}
let disrupted = false;
const wire: {
  input: string;
  legacy: boolean;
  request: unknown;
  body: unknown;
  status: number;
  ms: number;
}[] = [];
const call: Call = async (input, legacy) => {
  if (legacy && disrupted)
    return { status: 410, body: { reason: "controlled model retirement" } };
  const start = performance.now(),
    request = payload(input, legacy);
  const r = await fetch(
    "http://127.0.0.1:48763/v1/" +
      (legacy ? "completions" : "chat/completions"),
    {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(request),
      redirect: "error",
      signal: AbortSignal.timeout(12000),
    },
  );
  const body = await r.json();
  assert.equal(body.model, model);
  const record = {
    input,
    legacy,
    request,
    body,
    status: r.status,
    ms: performance.now() - start,
  };
  wire.push(record);
  return record;
};
async function main() {
  assert(!existsSync(destination), "Choose a fresh output path");
  assert.equal(process.env.AFTERSHIFT_LOCAL_MODEL, "true");
  await install(initial);
  const before = digest(read());
  const app = createServer(async (req, res) => {
    const x = examples.find((_, i) => req.url === "/tickets/" + i);
    if (!x) {
      res.writeHead(404).end();
      return;
    }
    try {
      const result = await ticket(read(), x.input, call);
      res
        .writeHead(result.status, { "content-type": "application/json" })
        .end(JSON.stringify({ route: result.route }));
    } catch {
      res.writeHead(503).end();
    }
  });
  await new Promise<void>((resolve) => app.listen(0, "127.0.0.1", resolve));
  async function probe() {
    const rows = [];
    for (const [i, x] of examples.entries()) {
      const r = await fetch(
        "http://127.0.0.1:" +
          (app.address() as AddressInfo).port +
          "/tickets/" +
          i,
        { signal: AbortSignal.timeout(15000) },
      );
      const body = await r.json();
      rows.push({
        ...x,
        status: r.status,
        actual: body.route,
        pass: r.status === 200 && x.expected === body.route,
      });
    }
    return rows;
  }
  try {
    const working = await probe();
    assert(working.every((x) => x.pass));
    disrupted = true;
    const outage = await probe();
    assert(outage.every((x) => x.status === 410));
    const advice: unknown[] = [];
    const plan = await synthesize(call, async (p, f) => {
      const record = await advise(brief, { patch: p, failure: f });
      advice.push({ inputHash: digest([brief, p, f]), ...record });
      return record.decision.patch;
    });
    assert(plan.accepted);
    const independent = await verify(plan.accepted, call, [2, 3]);
    assert(independent.every((t) => t.pass));
    const evidence = {
      contract,
      paths,
      plan,
      independent,
      before,
      advice,
      version: 1,
    };
    const approval = digest(evidence);
    assert(
      process.argv.includes("--approve-sandbox"),
      "Sandbox authorization required",
    );
    authorize(evidence, 1, 1, approval);
    let post: Awaited<ReturnType<typeof probe>> = [];
    await reversible<Config>(initial, plan.accepted, install, async () => {
      post = await probe();
      return post.every((t) => t.pass);
    });
    const applied = read();
    await install(initial);
    assert(isLegacy(read()));
    assert.equal(digest(read()), before);
    const stillDown = await probe();
    assert(stillDown.every((x) => x.status === 410));
    disrupted = false;
    const restored = await probe();
    assert(restored.every((x) => x.pass));
    writeFileSync(
      destination,
      JSON.stringify(
        {
          recordedAt: new Date(),
          working,
          outage,
          evidence,
          approval,
          applied,
          post,
          stillDown,
          restored,
          after: digest(read()),
          wire,
        },
        null,
        2,
      ) + "\n",
    );
    console.log({
      planner: plan.planner,
      wire: wire.length,
      post: post.length,
      restored: restored.length,
    });
  } finally {
    await install(initial);
    app.close();
  }
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
