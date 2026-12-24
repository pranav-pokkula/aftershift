import { chromium } from "@playwright/test";
import { writeFileSync } from "node:fs";
import assert from "node:assert/strict";
const browser = await chromium.launch();
const rows = [];
try {
  for (const width of [375, 1440]) {
    const ctx = await browser.newContext({ viewport: { width, height: 900 } });
    const page = await ctx.newPage();
    await page.goto("http://127.0.0.1:3111/workspace?start=compiler");
    const button = (name) => page.getByRole("button", { name });
    for (const [stage, label] of [
      ["impact", "Rehearse migration"],
      ["plan", "Approve sandbox"],
      ["applied", "Restore previous"],
      ["restored", "Rehearse again"],
    ]) {
      await button(label).waitFor({ timeout: 10000 });
      await page.evaluate(() =>
        document.querySelectorAll("details").forEach((e) => (e.open = true)),
      );
      const result = await page.evaluate(() => {
        const luminance = (rgb) =>
          rgb
            .match(/[\d.]+/g)
            .slice(0, 3)
            .map((x) => Number(x) / 255)
            .map((x) =>
              x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4,
            )
            .reduce((a, x, i) => a + x * [0.2126, 0.7152, 0.0722][i], 0);
        const checked = [];
        for (const node of document.querySelectorAll("main,main *")) {
          if (
            !node.getClientRects().length ||
            ![...node.childNodes].some(
              (n) => n.nodeType === 3 && n.textContent.trim(),
            )
          )
            continue;
          const style = getComputedStyle(node);
          let at = node;
          while (
            at &&
            getComputedStyle(at).backgroundColor === "rgba(0, 0, 0, 0)"
          )
            at = at.parentElement;
          if (!at) continue;
          const a = luminance(style.color),
            b = luminance(getComputedStyle(at).backgroundColor);
          const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
          checked.push({
            tag: node.tagName,
            ratio: Math.round(ratio * 100) / 100,
          });
        }
        return {
          count: checked.length,
          min: Math.min(...checked.map((c) => c.ratio)),
          failures: checked.filter((c) => c.ratio < 4.5),
          overflow: document.documentElement.scrollWidth > innerWidth,
        };
      });
      rows.push({ width, stage, ...result });
      if (stage !== "restored") await button(label).click();
    }
    await ctx.close();
  }
  writeFileSync(
    ".private/contrast-retest.json",
    JSON.stringify(rows, null, 2) + "\n",
  );
  console.log(rows);
  assert(rows.every((r) => !r.overflow && !r.failures.length));
} finally {
  await browser.close();
}
