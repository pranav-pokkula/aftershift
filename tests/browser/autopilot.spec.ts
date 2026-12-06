import { test, expect } from "@playwright/test";
test("one initiation reaches a verified recommendation, exports evidence, approves and rolls back", async ({
  page,
}) => {
  await page.goto("/workspace?start=demo");
  const run = page.getByRole("button", { name: "Run Autopilot", exact: true });
  await expect(run).toBeVisible();
  const t = performance.now();
  await run.click();
  const approve = page.getByRole("button", {
    name: "Approve workspace change",
  });
  await expect(approve).toBeVisible();
  console.log("One-click recommendation ms", Math.round(performance.now() - t));
  await expect(page.getByText(/Meridian Bridge · Failed/)).toBeVisible();
  await page.reload();
  await expect(approve).toBeVisible();
  await approve.click();
  await expect(
    page.getByRole("heading", { name: "Workspace migration verified" }),
  ).toBeVisible();
  const file = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export Continuity Receipt" }).click();
  const stream = await (await file).createReadStream();
  const bytes = [];
  for await (const part of stream!) bytes.push(part);
  const receipt = JSON.parse(Buffer.concat(bytes).toString());
  expect(receipt.appliedChanges).toHaveLength(2);
  expect(receipt.postcheck.passed).toBe(true);
  expect(
    receipt.history.filter((a: { event: string }) => a.event === "approve"),
  ).toHaveLength(1);
  await page
    .getByRole("button", { name: "Roll back workspace change" })
    .click();
  await expect(
    page.getByRole("heading", { name: "Previous graph restored" }),
  ).toBeVisible();
});
