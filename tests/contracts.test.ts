import { test } from "node:test";
import assert from "node:assert/strict";
import { command, advance, fresh } from "../lib/workflow";
import {
  contractSchema,
  referenceContracts,
  verifyExchange,
} from "../lib/contracts";
import { defaultLimits, candidates } from "../lib/planning";
import { portfolio } from "../lib/fixtures";
import { readRadar, matchEvent } from "../lib/radar";
async function investigation(secondary?: string, custom = false) {
  let v = 0,
    s = fresh("demo");
  if (custom) s.contract = referenceContracts[1];
  const step = async (cmd: unknown) => {
    s = (await advance(s, command.parse(cmd), v++)).state;
  };
  await step({
    type: "autopilot",
    text: "Aster Route v1 will retire on 2028-08-01.",
    secondary,
  });
  while (s.pilot?.active && v < 8) await step({ type: "continue" });
  return s;
}
test("concurrent retirement excludes the replacement from rehearsal and approval", async () => {
  const s = await investigation("Relay Standard v2 will retire on 2028-08-01.");
  assert.equal(s.runs.at(-1)?.providerId, "cedar-v3");
  assert.ok(s.seal);
  assert.ok(s.plans.find((p) => p.id === "relay-v2")?.reasons.length);
  const blocked = await investigation(
    "Basin Store v4 will retire on 2028-08-01.",
  );
  assert.equal(blocked.phase, "Blocked");
  assert.equal(blocked.seal, null);
});
test("additional contract fails closed and rejects code or malformed expected values", async () => {
  const s = await investigation(undefined, true);
  assert.equal(s.phase, "Blocked");
  assert.equal(s.seal, null);
  assert.equal(
    contractSchema.safeParse({
      ...referenceContracts[0],
      script: "unrecognized",
    }).success,
    false,
  );
  const result = verifyExchange(referenceContracts[0], 0, {
    status: 500,
    body: { route: 1 },
    latencyMs: 30000,
  });
  assert.deepEqual(result, {
    schema: false,
    semantic: false,
    status: false,
    latency: false,
    passed: false,
  });
});
test("projected quota includes existing replacement demand across the portfolio", () => {
  const g = portfolio();
  g.nodes.push({
    id: "relay-v2",
    kind: "provider",
    name: "Relay Standard",
    version: "v2",
  });
  g.nodes.find((n) => n.id === "archive")!.monthlyRequests = 190000;
  g.edges.push({
    from: "archive",
    to: "relay-v2",
    status: "confirmed",
    source: "Known existing dependency",
  });
  const p = candidates(g, "aster-v1", 90000, defaultLimits).find(
    (p) => p.id === "relay-v2",
  )!;
  assert.equal(p.volume, 270000);
  assert.equal(p.affectedVolume, 80000);
  assert.ok(p.reasons.some((r) => r.includes("quota")));
});
test("official releases deduplicate, retain a bounded excerpt and match the actual portfolio", async () => {
  const e = {
    id: 123,
    name: "Release",
    tag_name: "v1",
    published_at: "2026-12-03T12:00:00Z",
    html_url: "https://github.com/googleapis/js-genai/releases/tag/v1",
    body: "a".repeat(1000),
    prerelease: false,
    draft: false,
  };
  const scan = await readRadar(async (url) =>
    String(url).includes("googleapis")
      ? Response.json([e, e])
      : new Response(null, { status: 429 }),
  );
  assert.equal(scan.events.length, 1);
  assert.equal(scan.events[0].excerpt.length, 700);
  assert.deepEqual(scan.failed, [
    "Anthropic",
    "Gemini changelog",
    "Gemini deprecations",
    "OpenAI",
  ]);
  const graph = portfolio();
  assert.deepEqual(matchEvent(scan.events[0], graph), []);
  graph.nodes.push({ kind: "provider", name: "Gemini", id: "gemini" });
  assert.deepEqual(matchEvent(scan.events[0], graph), ["gemini"]);
});
