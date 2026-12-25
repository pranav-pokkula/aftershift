import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
import { verifyAudit } from "../../lib/policy/session";
for (const width of [360, 1280])
  test(
    "new rewards investigation, withheld approval, reload and restoration " +
      width,
    async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      const button = (name: string) => page.getByRole("button", { name });
      await page.goto("/");
      await page.getByLabel("Use Gemini").uncheck();
      await button("Run balanced search").click();
      await expect(button("Approve in sandbox")).toBeVisible();
      await button("Limit to one check").click();
      await expect(page.getByText("Approval blocked.")).toBeVisible();
      await expect(button("Approve in sandbox")).toHaveCount(0);
      await button("Finish testing").click();
      await button("Approve in sandbox").click();
      await expect(button("Roll back policy")).toBeVisible();
      await page.reload();
      await expect(button("Roll back policy")).toBeVisible();
      await expect(page.locator("output")).toContainText("0 points");
      await button("Goodwill pass").click();
      await expect(page.locator("output")).toContainText("+80");
      await button("Goodwill pass").click();
      await expect(page.locator("output")).not.toContainText("+80");
      await button("Roll back policy").click();
      await expect(page.locator("output")).toContainText("+80");
      await expect(page.getByLabel("Use Gemini")).not.toBeChecked();
      const download = page.waitForEvent("download");
      await button("Download evidence").click();
      const evidence = verifyAudit(
        JSON.parse(readFileSync(await (await download).path(), "utf8")),
      );
      expect(evidence.phase).toBe("restored");
      expect(evidence.data.steps.length).toBe(9);
      await button("Show a case").click();
      await expect(
        page.getByText(/Gemini proposed the wrong rule/),
      ).toBeVisible();
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBeTruthy();
    },
  );
