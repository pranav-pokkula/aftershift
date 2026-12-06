import { chromium } from "playwright";
import { writeFileSync } from "node:fs";
const origin = process.env.TEST_URL || "http://127.0.0.1:3112";
const manual = process.argv.includes("--manual");
const browser = await chromium.launch();
const sessions = [];
try {
  for (let i = 0; i < 3; i++) {
    const ctx = await browser.newContext({
      baseURL: origin,
      reducedMotion: "reduce",
    });
    const page = await ctx.newPage();
    const button = (name) => page.getByRole("button", { name, exact: true });
    const opened = performance.now();
    await page.goto("/workspace?start=demo");
    await button(manual ? "Inspect change" : "Run Autopilot").waitFor();
    const start = performance.now();
    const actions = manual
      ? [
          "Inspect change",
          "Interpret notice",
          "Generate recovery plans",
          "Rehearse Meridian Bridge",
          "Rehearse Relay Standard",
        ]
      : ["Run Autopilot"];
    for (const action of actions) {
      await button(action).click();
      if (action === "Rehearse Meridian Bridge")
        await page.getByText("Failed", { exact: true }).waitFor();
    }
    await button(
      manual ? "Approve rehearsal migration" : "Approve workspace change",
    ).waitFor();
    const recommendation = performance.now();
    await button(
      manual ? "Approve rehearsal migration" : "Approve workspace change",
    ).click();
    await button(
      manual ? "Roll back rehearsal state" : "Roll back workspace change",
    ).click();
    await page
      .getByText(manual ? "Superseded" : "Previous graph restored", {
        exact: true,
      })
      .first()
      .waitFor();
    sessions.push({
      openMs: start - opened,
      clicksToRecommendation: actions.length,
      recommendationMs: recommendation - start,
      throughRollbackMs: performance.now() - start,
    });
    await ctx.close();
  }
} finally {
  await browser.close();
}
const report = {
  origin,
  mode: manual ? "manual-deterministic" : "autopilot-recorded-qwen",
  runs: sessions,
};
const target = process.argv.find((a) => a.endsWith(".json"));
if (target) writeFileSync(target, JSON.stringify(report, null, 2) + "\n");
console.log(report);
