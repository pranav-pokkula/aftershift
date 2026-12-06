import { test, expect } from "@playwright/test";
test("custom contract blocks an incompatible workspace and operating assumptions exclude unavailable replacements", async ({
  page,
}) => {
  await page.goto("/workspace?start=demo");
  await page.getByRole("button", { name: "Changes", exact: true }).click();
  await page.getByText("What If? simulator", { exact: true }).click();
  await page.getByRole("checkbox", { name: "Relay Standard" }).check();
  const panel = page
    .locator("details")
    .filter({ has: page.getByText("What If? simulator", { exact: true }) });
  await expect(panel).toContainText("Provider unavailable in this scenario");
  await page
    .getByRole("button", { name: "Apply assumptions to workspace" })
    .click();
  await expect
    .poll(
      async () =>
        (await (await page.request.get("/api/workspace?kind=demo")).json())
          .state.conditions?.unavailable,
    )
    .toEqual(["relay-v2"]);
  await page.getByRole("button", { name: "Rehearsals", exact: true }).click();
  await page.getByText("Contract Studio", { exact: true }).click();
  await page.getByLabel("Start from a contract").selectOption("1");
  await page.getByRole("button", { name: "Save requirements" }).click();
  await expect(page.getByText("Saved for the next rehearsal.")).toBeVisible();
  await page.getByRole("button", { name: "Overview", exact: true }).click();
  await page
    .getByRole("button", { name: "Run Autopilot", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Investigation blocked" }),
  ).toBeVisible();
  const result = await (
    await page.request.get("/api/workspace?kind=demo")
  ).json();
  expect(result.state.seal).toBeNull();
  expect(result.state.runs.every((r: { passed: boolean }) => !r.passed)).toBe(
    true,
  );
});
