import { chromium } from "@playwright/test";
import { writeFileSync, mkdirSync, existsSync } from "node:fs";
import { setTimeout as pause } from "node:timers/promises";
import assert from "node:assert/strict";
const [base, dir, mode] = process.argv.slice(2);
if (
  !base ||
  !dir ||
  existsSync(dir) ||
  (!/^http:\/\/127\.0\.0\.1:\d+$/.test(base) &&
    base !== "https://aftershift-nine.vercel.app")
)
  throw Error("Supply local or project origin and a new directory");
const live = mode === "--live";
mkdirSync(dir, { recursive: true });
const b = await chromium.launch();
const log = [];
let next = 0;
try {
  for (const [index, width] of [
    1440, 375, 1024, 390, 1280, 820, 360, 1366, 412, 1440,
  ].entries()) {
    if (next > Date.now()) await pause(next - Date.now());
    const c = await b.newContext({ viewport: { width, height: 900 } });
    const p = await c.newPage(),
      button = (name) => p.getByRole("button", { name });
    const row = {
      index,
      width,
      api: [],
      errors: [],
      liveRequested: live,
      passed: false,
    };
    log.push(row);
    p.on("response", (r) => {
      if (r.url().includes("/api/workspace")) row.api.push(r.status());
    });
    p.on("pageerror", (e) => row.errors.push(e.name));
    async function check(stage) {
      assert(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
      if (index < 2)
        await p.screenshot({
          path: dir + "/" + stage + width + ".jpg",
          quality: 94,
        });
    }
    const start = performance.now();
    try {
      await p.goto(base + "/payment");
      await button("Find a fix with Gemini").waitFor();
      await check("original");
      if (index % 3 === 1) {
        await p.getByLabel("Live AI").uncheck();
        await button("Try with full").click();
        await button("Add partial").waitFor();
        assert.equal(await button("Approve in sandbox").count(), 0);
        row.ambiguity = "blocked";
        if (live) await p.getByLabel("Live AI").check();
      } else if (!live) await p.getByLabel("Live AI").uncheck();
      const time = performance.now();
      next = Date.now() + (live ? 17000 : 0);
      await button(index % 3 === 1 ? "Add partial" : "Find a fix").click();
      await button("Approve in sandbox").waitFor();
      row.previewMs = Math.round(performance.now() - time);
      row.mode = await p.locator(".fine").innerText();
      assert.equal(await p.locator("output").first().innerText(), "$42.00");
      await check("preview");
      await button("Approve in sandbox").click();
      await button("Roll back").waitFor();
      await p.reload();
      await button("Roll back").waitFor();
      const slider = p.getByRole("slider");
      await slider.press("End");
      assert.equal(await p.locator("output").last().innerText(), "Unlocked");
      await slider.press("Home");
      assert.equal(await p.locator("output").last().innerText(), "Locked");
      await check("installed");
      await button("Roll back").click();
      await p.getByText("Original reader restored", { exact: true }).waitFor();
      assert.equal(await p.locator("output").first().innerText(), "$80.00");
      row.recoveryMs = Math.round(performance.now() - start);
      await check("rollback");
      await p.getByText("Inspect tests", { exact: false }).click();
      const download = p.waitForEvent("download");
      await button("Download repair").click();
      await (await download).saveAs(dir + "/receipt-" + index + ".json");
      if (index % 3 === 0) {
        await p.getByRole("link", { name: "Test your JSON" }).click();
        await button("Check contract").click();
        await p
          .getByLabel("New response JSON")
          .fill('{"amount_captured":1999}');
        await button("Run new response").click();
        assert(
          (await p.locator("#lab pre").last().innerText()).includes("19.99"),
        );
        row.local = "passed";
      }
      if (index % 3 === 2) {
        await p.getByRole("link", { name: "Explore live demo" }).click();
        await button("Rehearse migration").click();
        await button("Approve sandbox").click();
        await button("Route ticket").click();
        await p.getByText("200 · access", { exact: true }).waitFor();
        await button("Restore previous").click();
        await p.getByText("The old reader is back.").waitFor();
        row.ticket = "restored";
      }
      assert(
        row.api.every((status) => status < 400) && row.errors.length === 0,
      );
      row.passed = true;
    } catch (e) {
      row.failure = String(e).slice(0, 250);
      await p
        .screenshot({ path: dir + "/failure-" + index + ".jpg" })
        .catch(() => {});
      process.exitCode = 1;
    } finally {
      row.elapsedMs = Math.round(performance.now() - start);
      writeFileSync(dir + "/report.json", JSON.stringify(log, null, 2) + "\n");
      console.log(index, width, row.passed, row.mode, row.failure);
      await c.close();
    }
  }
} finally {
  await b.close();
}
