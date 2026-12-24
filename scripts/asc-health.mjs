import { chromium } from "@playwright/test";
import { writeFileSync, mkdirSync } from "node:fs";
import assert from "node:assert/strict";
const base = process.argv[2] || "http://127.0.0.1:3100";
const dir = process.argv[3] || ".private/asc-visual";
mkdirSync(dir, { recursive: true });
const browser = await chromium.launch();
const measurements = [];
try {
  for (const width of [1440, 375, 1024, 390, 1280]) {
    const context = await browser.newContext({
      viewport: { width, height: 900 },
    });
    const page = await context.newPage();
    const requests = [];
    page.on("response", (r) => {
      if (r.url().includes("/api/workspace"))
        requests.push([r.request().method(), r.status()]);
    });
    const button = (name) => page.getByRole("button", { name });
    const started = performance.now();
    await page.goto(base + "/workspace?start=compiler");
    await button("Rehearse migration").waitFor({ timeout: 20000 });
    const ready = performance.now();
    const measure = async (stage) => {
      assert(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
      if (width === 1440 || width === 375)
        await page.screenshot({
          path: dir + "/" + stage + width + ".jpg",
          quality: 94,
          fullPage: true,
        });
    };
    await measure("notice");
    await button("Rehearse migration").click();
    await button("Approve sandbox").waitFor();
    const compiled = performance.now();
    await measure("repair");
    await button("Approve sandbox").click();
    await button("Restore previous").waitFor();
    await page.reload();
    await button("Route ticket").click();
    await page
      .locator("output")
      .getByText(/access/)
      .or(page.getByText("200 · access", { exact: true }))
      .first()
      .waitFor();
    await measure("verify");
    await button("Restore previous").click();
    await page.getByText("The old reader is back.").waitFor();
    await measure("restore");
    const restored = performance.now();
    await page.goto(base + "/workspace?start=demo");
    await button("Run Autopilot").first().waitFor();
    measurements.push({
      width,
      readyMs: Math.round(ready - started),
      rehearsedMs: Math.round(compiled - started),
      restoredMs: Math.round(restored - started),
      requests,
    });
    writeFileSync(
      dir + "/sessions.json",
      JSON.stringify(measurements, null, 2),
    );
    assert(requests.every(([, status]) => status < 400));
    await context.close();
  }
} finally {
  await browser.close();
}
