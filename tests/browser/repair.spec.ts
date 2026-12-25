import { test, expect } from "@playwright/test";
import { verifyRepair } from "../../lib/semantic/recovery";
import { readFileSync } from "node:fs";
for (const width of [360, 1280])
  test(
    "payment ambiguity, approval, reload, slider, undo and offline evidence " +
      width,
    async ({ page }) => {
      await page.setViewportSize({ width, height: 850 });
      await page.goto("/payment");
      const button = (name: string) => page.getByRole("button", { name });
      await page.getByLabel("Live AI").uncheck();
      await button("Try with full").click();
      await expect(
        page.getByText("Approval blocked", { exact: true }),
      ).toBeVisible();
      await expect(button("Approve in sandbox")).toHaveCount(0);
      await button("Add partial").click();
      await expect(page.locator("output").first()).toHaveText("$42.00");
      await button("Approve in sandbox").click();
      await expect(button("Roll back reader")).toBeVisible();
      await page.reload();
      await expect(button("Roll back reader")).toBeVisible();
      const slider = page.getByRole("slider");
      await slider.press("End");
      await expect(page.locator("output").last()).toHaveText("Unlocked");
      await slider.press("Home");
      await expect(page.locator("output").last()).toHaveText("Locked");
      await button("Roll back reader").click();
      await expect(page.locator("output").first()).toHaveText("$80.00");
      await page.getByText("Inspect tests", { exact: false }).click();
      const download = page.waitForEvent("download");
      await button("Download repair").click();
      expect(
        verifyRepair(
          JSON.parse(readFileSync(await (await download).path(), "utf8")),
        ).status,
      ).toBe("restored");
      await page.getByRole("link", { name: "Test your JSON" }).click();
      await button("Check contract").click();
      await page
        .getByLabel("New response JSON")
        .fill('{"amount_captured":1234}');
      await button("Run new response").click();
      await expect(page.locator("#lab pre").last()).toContainText("12.34");
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
    },
  );
test("replay compares distinct proposals, repeat failures and refusals without a model", async ({
  page,
}) => {
  await page.goto("/payment");
  const section = page.locator("#study");
  await expect(section).toContainText("0 / 3 examples passed");
  await expect(section).toContainText("18");
  await section.getByLabel("API").selectOption("fieldwalk");
  await section.getByLabel("Recording").selectOption("2");
  await expect(section).toContainText("Request failed");
  await section.getByLabel("API").selectOption("reading");
  await expect(section).toContainText("Blocked by the test contract");
});
