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

test("a lost checkpoint read resumes from its committed checkpoint and preserves the approval boundary", async ({
  page,
}) => {
  let dropped = false;
  await page.route("**/api/workspace?kind=demo", async (route) => {
    const req = route.request();
    if (!dropped && req.method() === "GET") {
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

test("the server reaches approval while the initiating browser is closed", async ({
  browser,
  playwright,
  baseURL,
}) => {
  const context = await browser.newContext({ baseURL });
  const page = await context.newPage();
  await page.goto("/workspace?start=demo");
  const button = page.getByRole("button", {
    name: "Run Autopilot",
    exact: true,
  });
  await button.waitFor();
  const storageState = await context.storageState();
  const response = page.waitForResponse(
    (r) =>
      r.request().method() === "POST" &&
      r.request().postDataJSON()?.command?.type === "autopilot",
  );
  await button.click();
  const checkpoint = await (await response).json();
  expect(checkpoint.state.pilot.active).toBe(true);
  await context.close();
  const observer = await playwright.request.newContext({
    baseURL,
    storageState,
  });
  try {
    await expect
      .poll(
        async () =>
          (await (await observer.get("/api/workspace?kind=demo")).json()).state
            .phase,
      )
      .toBe("Awaiting approval");
    const result = await (
      await observer.get("/api/workspace?kind=demo")
    ).json();
    expect(result.state.prior).toBeNull();
    expect(result.state.runs.map((r: { passed: boolean }) => r.passed)).toEqual(
      [false, true],
    );
  } finally {
    await observer.dispose();
  }
  const reopened = await browser.newContext({ baseURL, storageState });
  try {
    const page = await reopened.newPage();
    await page.goto("/workspace?start=demo");
    await expect(
      page.getByRole("button", { name: "Approve workspace change" }),
    ).toBeVisible();
  } finally {
    await reopened.close();
  }
});
