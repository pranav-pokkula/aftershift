import { quotaGate, geminiModels } from "../lib/model-quota";
import { test } from "node:test";
import assert from "node:assert/strict";
import { advance, command, fresh } from "../lib/workflow";
test("timeouts, quota responses, malformed JSON and unsupported IDs degrade with explicit provenance", async (t) => {
  t.mock.method(quotaGate, "reserve", async () => {});
  t.mock.method(quotaGate, "cool", async () => {});
  const saved = globalThis.fetch,
    old = { ...process.env };
  Object.assign(process.env, {
    GEMINI_API_KEY: "test-fixture",
    GEMINI_MODEL: geminiModels.routine,
    GEMINI_FREE_TIER_CONFIRMED: "true",
    AFTERSHIFT_LOCAL_MODEL: "false",
  });
  try {
    for (const fault of [
      "timeout",
      "quota",
      "invalid",
      "unsupported",
      "unavailable",
    ]) {
      let calls = 0;
      globalThis.fetch = async () => {
        calls++;
        if (fault === "timeout")
          throw new DOMException("Timed out", "TimeoutError");
        if (fault === "quota" || fault === "unavailable")
          return Response.json({}, { status: fault === "quota" ? 429 : 503 });
        return Response.json({
          candidates: [
            {
              content: {
                parts: [
                  {
                    text:
                      fault === "invalid"
                        ? "{"
                        : JSON.stringify({
                            kind: "retirement",
                            providerId: "not-in-portfolio",
                          }),
                  },
                ],
              },
            },
          ],
        });
      };
      const out = await advance(
        fresh("demo"),
        command.parse({
          type: "autopilot",
          text: "Aster Route v1 will retire on 2028-01-15.",
          live: true,
        }),
        0,
      );
      assert.equal(out.state.facts?.providerId, "aster-v1");
      assert.equal(out.state.seal, null);
      assert.match(out.state.telemetry[0].validation, /rules/i);
      assert.equal(
        out.state.telemetry[0].mode,
        fault === "unsupported" ? "live" : "deterministic",
      );
      assert.equal(calls, fault === "unavailable" ? 2 : 1);
    }
  } finally {
    globalThis.fetch = saved;
    for (const name of [
      "GEMINI_API_KEY",
      "GEMINI_MODEL",
      "GEMINI_FREE_TIER_CONFIRMED",
      "AFTERSHIFT_LOCAL_MODEL",
    ]) {
      if (old[name] === undefined) delete process.env[name];
      else process.env[name] = old[name];
    }
  }
});
