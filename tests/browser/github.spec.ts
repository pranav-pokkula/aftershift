import { test, expect } from "@playwright/test";
test("discover a real public repository using GitHub", async ({ page }) => {
  await page.goto("/workspace?start=customer");
  await page.getByRole("button", { name: "Connections", exact: true }).click();
  await page.getByLabel("Public repository").fill("openai/openai-node");
  await page.getByRole("button", { name: "Inspect repository" }).click();
  await expect(page.locator(".crumb")).toContainText("openai/openai-node", {
    timeout: 25000,
  });
  await page.getByRole("button", { name: "Applications", exact: true }).click();
  await expect(
    page.getByText(/openai\/openai-node @ [a-f0-9]{40}/),
  ).toBeVisible();
});
