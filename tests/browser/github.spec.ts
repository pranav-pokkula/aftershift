import { test, expect } from "@playwright/test";
test("discover a real public repository using GitHub", async ({ page }) => {
  await page.goto("/workspace?start=customer");
  await page.getByRole("button", { name: "Connections", exact: true }).click();
  await page.getByLabel("Public repository").fill("pranav-pokkula/aftershift");
  await page.getByRole("button", { name: "Inspect repository" }).click();
  await expect(page.locator(".crumb")).toContainText(
    "pranav-pokkula/aftershift",
    {
      timeout: 25000,
    },
  );
  await page.getByRole("button", { name: "Applications", exact: true }).click();
  await expect(
    page.locator(".row").filter({ hasText: "PostgreSQL" }).first(),
  ).toBeVisible();
  await expect(
    page.getByText(/pranav-pokkula\/aftershift @ [a-f0-9]{40}/),
  ).toBeVisible();
});
