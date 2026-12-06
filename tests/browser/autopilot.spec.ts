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

test("a lost continuation resumes from its committed checkpoint and preserves the approval boundary", async ({
  page,
}) => {
  let dropped = false;
  await page.route("**/api/workspace?kind=demo", async (route) => {
    const req = route.request();
    if (
      !dropped &&
      req.method() === "POST" &&
      req.postDataJSON()?.command?.type === "continue"
    ) {
      dropped = true;
      await route.abort("connectionreset");
      return;
    }
    await route.continue();
  });
  await page.goto("/workspace?start=demo");
  await page
    .getByRole("button", { name: "Run Autopilot", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Retry checkpoint" }),
  ).toBeVisible();
  await page.reload();
  await expect(
    page.getByRole("button", { name: "Approve workspace change" }),
  ).toBeVisible();
  const state = await (
    await page.request.get("/api/workspace?kind=demo")
  ).json();
  expect(state.state.phase).toBe("Awaiting approval");
  expect(state.state.prior).toBeNull();
  expect(
    state.audit.filter((e: { event: string }) => e.event === "notice"),
  ).toHaveLength(1);
});

test("fault during final verification restores the database-backed portfolio", async ({
  page,
}) => {
  await page.goto("/workspace?start=demo");
  await page.getByRole("button", { name: "Changes", exact: true }).click();
  const before = await (
    await page.request.get("/api/workspace?kind=demo")
  ).json();
  await page.getByText("Controlled simulation faults").click();
  await page.getByLabel("Malformed response after approval").check();
  await page
    .getByRole("button", { name: "Run Autopilot", exact: true })
    .click();
  await page.getByRole("button", { name: "Approve workspace change" }).click();
  await expect(
    page.getByRole("heading", { name: "Investigation blocked" }),
  ).toBeVisible();
  const after = await (
    await page.request.get("/api/workspace?kind=demo")
  ).json();
  expect(after.state.graph).toEqual(before.state.graph);
  expect(after.state.postcheck.passed).toBe(false);
  expect(after.state.receipt).toBeNull();
});
