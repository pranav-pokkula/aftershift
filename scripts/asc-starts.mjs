import { chromium } from "@playwright/test";
import { writeFileSync } from "node:fs";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { randomUUID } from "node:crypto";
import assert from "node:assert/strict";
const target = new URL(process.env.DATABASE_URL || "http://invalid");
if (!["127.0.0.1", "localhost"].includes(target.hostname))
  throw Error("Use a dedicated loopback PostgreSQL database");
const rows = [];
const browser = await chromium.launch();
try {
  for (const port of [3132, 3133, 3134]) {
    const server = spawn(
      process.execPath,
      [
        "node_modules/next/dist/bin/next",
        "start",
        "--hostname",
        "127.0.0.1",
        "--port",
        String(port),
      ],
      { stdio: ["ignore", "pipe", "ignore"] },
    );
    try {
      await new Promise((ok, reject) => {
        const timer = setTimeout(
          () => reject(Error("local start timeout")),
          15000,
        );
        server.stdout.on("data", (s) => {
          if (s.toString().includes("Ready")) {
            clearTimeout(timer);
            ok();
          }
        });
      });
      for (const cold of [true, false]) {
        const ctx = await browser.newContext();
        const page = await ctx.newPage(),
          start = performance.now();
        await page.goto(
          "http://127.0.0.1:" + port + "/workspace?start=compiler",
        );
        await page
          .getByRole("button", { name: "Rehearse migration" })
          .waitFor({ timeout: 12000 });
        rows.push({ port, cold, ms: Math.round(performance.now() - start) });
        await ctx.close();
      }
    } finally {
      server.kill("SIGTERM");
      if (server.exitCode === null) await once(server, "exit");
    }
  }
  writeFileSync(
    ".private/start-retest.json",
    JSON.stringify(rows, null, 2) + "\n",
  );
  if (
    !process.argv.includes("--check-free-live") ||
    process.env.GEMINI_FREE_TIER_CONFIRMED !== "true"
  ) {
    console.log(rows);
  } else {
    const origin = "https://aftershift-nine.vercel.app";
    const ctx = await browser.newContext();
    const post = async (data) => {
      const r = await ctx.request.post(origin + "/api/workspace?kind=demo", {
        headers: { origin },
        data,
      });
      assert(r.ok(), String(r.status()));
      return r.json();
    };
    let v = await post({ type: "open", kind: "demo", requestId: randomUUID() });
    assert(v.live && v.modelLabel === "Gemini");
    const step = async (command) =>
      (v = await post({
        workspace: v.id,
        version: v.version,
        operation: randomUUID(),
        command,
      }));
    await step({
      type: "autopilot",
      text: "Aster Route v1 will retire on 2027-01-15. Requests after that date will be rejected.",
      live: true,
    });
    for (let i = 0; i < 20 && v.state.pilot.active; i++) {
      await new Promise((r) => setTimeout(r, 1100));
      v = await (
        await ctx.request.get(origin + "/api/workspace?kind=demo")
      ).json();
    }
    const roles = v.state.telemetry.map((t) => ({
      model: t.model,
      mode: t.mode,
      transport: t.transport,
      ms: t.latencyMs,
      tokens: t.usage?.totalTokenCount,
      attempts: t.attempts,
    }));
    assert.equal(v.state.phase, "Awaiting approval");
    await step({ type: "approve", seal: v.state.seal });
    assert(v.state.postcheck.passed);
    await step({ type: "rollback" });
    assert.equal(v.state.phase, "Superseded");
    writeFileSync(
      ".private/live-retest.json",
      JSON.stringify(
        { measured: new Date(), roles, verified: true, rolledBack: true },
        null,
        2,
      ) + "\n",
    );
    console.log(rows, roles);
  }
} finally {
  await browser.close();
}
