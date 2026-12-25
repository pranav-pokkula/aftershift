import { chromium } from "@playwright/test";
import { mkdirSync, writeFileSync, readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { setTimeout as sleep } from "node:timers/promises";
const [base, folder, mode] = process.argv.slice(2);
assert(
  /^http:\/\/127\.0\.0\.1:\d+$/.test(base) ||
    base === "https://aftershift-nine.vercel.app",
);
mkdirSync(folder);
const live = mode === "--live";
const browser = await chromium.launch();
const log = [];
let next = 0;
try {
  for (const [index, width] of [
    1440, 375, 1024, 390, 1280, 820, 360, 1366, 412, 1440,
  ].entries()) {
    await sleep(Math.max(0, next - Date.now()));
    const context = await browser.newContext({
      viewport: { width, height: 900 },
    });
    const p = await context.newPage(),
      btn = (name) => p.getByRole("button", { name });
    const row = {
      index,
      width,
      passed: false,
      liveRequested: live,
      api: [],
      errors: [],
    };
    log.push(row);
    p.on("pageerror", (e) => row.errors.push(e.name));
    p.on("response", (r) => {
      if (r.url().includes("/api/workspace")) row.api.push(r.status());
    });
    async function shot(name) {
      assert(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
      if (index < 2)
        await p.screenshot({
          path: folder + "/" + name + width + ".jpg",
          quality: 95,
        });
    }
    async function status() {
      return p.locator(".fine").innerText();
    }
    async function save(name) {
      const event = p.waitForEvent("download");
      await btn(
        name === "tests" ? "Export regression tests" : "Download evidence",
      ).click();
      const path = folder + "/" + name + "-" + index + ".json";
      await (await event).saveAs(path);
      return JSON.parse(readFileSync(path, "utf8"));
    }
    try {
      const start = performance.now();
      await p.goto(base);
      await btn("Find missing tests").waitFor();
      await shot("old");
      if (!live) await p.getByLabel("Use Gemini").uncheck();
      const t = performance.now();
      next = Date.now() + (live ? 18000 : 0);
      await btn(live ? "Find missing tests" : "Run balanced search").click();
      await btn("Approve in sandbox").waitFor();
      row.previewMs = Math.round(performance.now() - t);
      row.source = await status();
      await shot("preview");
      const initial = await save("initial");
      row.questions = initial.data.steps.length;
      assert.equal(initial.data.remaining, 1);
      assert.deepEqual(initial.data.failures, []);
      if (index % 2 === 0) {
        await btn("Limit to one check").click();
        await btn("Finish testing").waitFor();
        row.blocked = await status();
        assert.equal(await btn("Approve in sandbox").count(), 0);
        await shot("blocked");
        await btn("Finish testing").click();
        await btn("Approve in sandbox").waitFor();
        row.reuse = await status();
        if (initial.data.source === "live")
          assert(row.reuse.includes("Cached Gemini"));
      }
      await save("tests");
      await btn("Approve in sandbox").click();
      await btn("Roll back policy").waitFor();
      await p.reload();
      await btn("Roll back policy").waitFor();
      const output = () => p.locator("output").innerText();
      assert(!(await output()).includes("+80"));
      await btn("Goodwill pass").click();
      assert((await output()).includes("+80"));
      await btn("Goodwill pass").click();
      await shot("installed");
      await btn("Roll back policy").click();
      await p.getByText("Bug reproduced.").waitFor();
      assert((await output()).includes("+80"));
      row.rollbackMs = Math.round(performance.now() - start);
      const restored = await save("restored");
      assert.equal(restored.phase, "restored");
      assert.deepEqual(restored.mismatches, [7, 15, 23, 31]);
      if (index === 0) {
        if (live && initial.data.source !== "live")
          await p.getByLabel("Use Gemini").uncheck();
        // Same cookie, same application, no new call while reusing the saved interpretation.
        for (let i = 0; i < 4; i++) {
          await btn(
            live && initial.data.source === "live"
              ? "Reuse Gemini"
              : "Run balanced",
          ).click();
          await btn("Approve in sandbox").waitFor();
          if (initial.data.source === "live")
            assert((await status()).includes("Cached Gemini"));
          await btn("Approve in sandbox").click();
          await btn("Roll back policy").click();
          await p.getByText("Bug reproduced.").waitFor();
        }
        row.extraCycles = 4;
      }
      if (index === 9 && live) {
        row.freshSeries = [row.source];
        for (let n = 0; n < 2; n++) {
          await sleep(Math.max(0, next - Date.now()));
          next = Date.now() + 18000;
          await btn("Request fresh Gemini analysis").click();
          await btn("Approve in sandbox").waitFor();
          const record = await save("fresh" + n);
          row.freshSeries.push(await status());
          assert.equal(record.data.scope, initial.data.scope);
          assert.equal(record.data.source, "live");
          await btn("Approve in sandbox").click();
          await btn("Roll back policy").click();
          await p.getByText("Bug reproduced.").waitFor();
        }
      }
      assert(row.api.every((x) => x < 400) && !row.errors.length);
      row.passed = true;
    } catch (e) {
      row.failure = String(e).slice(0, 300);
      process.exitCode = 1;
      await p
        .screenshot({ path: folder + "/failed" + index + ".jpg" })
        .catch(() => {});
    } finally {
      console.log(index, row.passed, row.source, row.questions, row.failure);
      writeFileSync(
        folder + "/report.json",
        JSON.stringify(log, null, 2) + "\n",
      );
      await context.close();
    }
  }
} finally {
  await browser.close();
}
