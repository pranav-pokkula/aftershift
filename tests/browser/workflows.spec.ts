import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
test("judge traces, rehearses failure, verifies, rolls back, runs lab and resets", async ({
  page,
}) => {
  await page.goto("/workspace?start=demo");
  await expect(page.getByRole("heading", { name: "Overview" })).toBeVisible();
  await page.getByRole("button", { name: "Inspect change" }).click();
  await page.getByRole("button", { name: "Interpret notice" }).click();
  await expect(
    page.getByRole("heading", { name: "Affected paths" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Generate recovery plans" }).click();
  await expect(
    page.getByRole("button", { name: "Rehearse Bloom Text" }),
  ).toBeDisabled();
  await page.getByRole("button", { name: "Rehearse Meridian Bridge" }).click();
  await expect(page.getByText("Failed", { exact: true })).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Approve rehearsal migration" }),
  ).toHaveCount(0);
  await page
    .getByRole("checkbox", { name: "Inject malformed login response" })
    .check();
  await page.getByRole("button", { name: "Rehearse Relay Standard" }).click();
  await expect(
    page.getByText("relay-v2.sim.1", { exact: false }),
  ).toBeVisible();
  await expect(page.locator("summary .warn")).toHaveCount(1);
  await page
    .getByRole("checkbox", { name: "Inject malformed login response" })
    .uncheck();
  await page.getByRole("button", { name: "Rehearse Relay Standard" }).click();
  await page
    .getByRole("button", { name: "Approve rehearsal migration" })
    .click();
  await expect(page.getByText("Verification receipt")).toBeVisible();
  await page.reload();
  await page.getByRole("button", { name: "Rehearsals", exact: true }).click();
  await expect(page.getByText("Verified", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Roll back rehearsal state" }).click();
  await expect(page.getByText("Superseded", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Evaluation lab" }).click();
  await page.getByRole("button", { name: "Run evaluation" }).click();
  await expect(page.getByText(/107 of 107 passed/)).toBeVisible();
  await page.getByRole("button", { name: "Audit trail" }).click();
  await expect(
    page.getByText("Approved rehearsal-state migration to Relay Standard"),
  ).toBeVisible();
  await page.getByRole("button", { name: "Settings" }).click();
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Reset workspace" }).click();
  await expect(page.getByRole("heading", { name: "Overview" })).toBeVisible();
});
test("customer rejects invalid manifests, imports portfolio and confirms billing preview", async ({
  page,
}) => {
  await page.goto("/workspace?start=customer");
  await page.getByRole("button", { name: "Connections", exact: true }).click();
  await page.getByLabel("Manifest JSON").fill('{"schemaVersion":7}');
  await page
    .getByRole("button", { name: "Import manifest", exact: true })
    .click();
  await expect(page.getByRole("main").getByRole("alert")).toContainText(
    "schemaVersion",
  );
  await page
    .getByLabel("Manifest JSON")
    .fill(readFileSync("public/examples/portfolio.json", "utf8"));
  await page
    .getByRole("button", { name: "Import manifest", exact: true })
    .click();
  await expect(page.locator(".crumb")).toContainText("Ternworks Studio");
  await page
    .getByLabel("Billing CSV text")
    .fill(readFileSync("public/examples/billing.csv", "utf8"));
  await page.getByRole("button", { name: "Preview billing" }).click();
  await expect(page.getByText("1 new · 0 duplicates")).toBeVisible();
  await page.getByRole("button", { name: "Confirm import" }).click();
  await expect(page.getByText("1 records")).toBeVisible();
  await page.getByRole("button", { name: "Preview billing" }).click();
  await expect(page.getByText("0 new · 1 duplicates")).toBeVisible();
  await page.getByRole("button", { name: "Applications", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Dependency evidence" }),
  ).toBeVisible();
});
test("separate cookie jars, version checks and repeated operations", async ({
  browser,
  baseURL,
}) => {
  const a = await browser.newContext({ baseURL }),
    b = await browser.newContext({ baseURL });
  const opts = (data: unknown) => ({ data, headers: { origin: baseURL! } });
  try {
    const va = await (
      await a.request.post(
        "/api/workspace",
        opts({ type: "open", kind: "demo" }),
      )
    ).json();
    const vb = await (
      await b.request.post(
        "/api/workspace",
        opts({ type: "open", kind: "demo" }),
      )
    ).json();
    expect(va.id).toBeTruthy();
    expect(vb.id).not.toEqual(va.id);
    expect((await b.request.get("/api/workspace?id=" + va.id)).status()).toBe(
      401,
    );
    const op = {
      workspace: va.id,
      version: 0,
      operation: randomUUID(),
      command: { type: "budget", cents: 9999 },
    };
    const results = await Promise.all([
      a.request.post("/api/workspace", opts(op)),
      a.request.post("/api/workspace", opts(op)),
    ]);
    expect(results.map((r) => r.status())).toEqual([200, 200]);
    expect((await results[0].json()).version).toBe(1);
    expect(
      (
        await a.request.post(
          "/api/workspace",
          opts({ ...op, operation: randomUUID() }),
        )
      ).status(),
    ).toBe(409);
    expect((await b.request.post("/api/workspace", opts(op))).status()).toBe(
      401,
    );
  } finally {
    await a.close();
    await b.close();
  }
});
test("mobile navigation and paths at 360 pixels", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/workspace");
  await page.getByText("Inspect dependency paths").click();
  await expect(page.locator(".atlas-list[open]")).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.getByRole("button", { name: "Changes", exact: true }).click();
  await expect(page.getByLabel("Source notice")).toBeVisible();
});

test("approval version, atomic concurrent commit, idempotent receipt and deletion", async ({
  request,
  baseURL,
}) => {
  const post = (data: unknown) =>
    request.post("/api/workspace", { data, headers: { origin: baseURL! } });
  let current = await (await post({ type: "open", kind: "demo" })).json();
  const operation = <T>(command: T) => ({
    workspace: current.id,
    version: current.version,
    operation: randomUUID(),
    command,
  });
  const apply = async (command: unknown) => {
    const res = await post(operation(command));
    expect(res.status()).toBe(200);
    current = await res.json();
  };
  await apply({
    type: "notice",
    text: "Aster Route v1 will retire on 2027-01-15.",
  });
  await apply({ type: "plan" });
  await apply({ type: "run", candidate: "relay-v2", inject: false });
  const stale = operation({ type: "approve", seal: current.state.seal });
  await apply({ type: "budget", cents: 15000 });
  expect((await post(stale)).status()).toBe(409);
  await apply({ type: "plan" });
  await apply({ type: "run", candidate: "relay-v2", inject: true });
  expect(current.state.seal).toBeNull();
  expect(
    (
      await post(operation({ type: "approve", seal: stale.command.seal }))
    ).status(),
  ).toBe(422);
  await apply({ type: "run", candidate: "relay-v2", inject: false });
  const approved = operation({ type: "approve", seal: current.state.seal });
  const responses = await Promise.all([post(approved), post(approved)]);
  for (const res of responses) {
    expect(res.status()).toBe(200);
    const v = await res.json();
    expect(v.state.phase).toBe("Verified");
    expect(
      v.audit.filter((a: { event: string }) => a.event === "approve"),
    ).toHaveLength(1);
  }
  expect((await post({ ...approved, operation: randomUUID() })).status()).toBe(
    409,
  );
  expect((await post({ type: "delete", workspace: current.id })).status()).toBe(
    200,
  );
  expect((await request.get("/api/workspace?id=" + current.id)).status()).toBe(
    401,
  );
});

test("landing opens isolated demo and customer in one profile, replay labels survive reload", async ({
  page,
}) => {
  await page.goto("/");
  await page
    .getByRole("link", { name: "Explore live demo", exact: true })
    .click();
  await page.getByRole("button", { name: "Changes", exact: true }).click();
  await page.getByLabel("Demo scenario").selectOption("quota");
  await expect(
    page.getByRole("heading", { name: "Monthly request allowance reduced" }),
  ).toBeVisible();
  await page.getByLabel("Interpretation & planning").selectOption("replay");
  await page.getByRole("button", { name: "Interpret notice" }).click();
  await expect(
    page
      .locator(".panel")
      .filter({ has: page.getByRole("heading", { name: "Source evidence" }) }),
  ).toContainText("recorded replay");
  await page.getByRole("button", { name: "Generate recovery plans" }).click();
  await expect(
    page.getByText("No feasible migration.", { exact: false }),
  ).toBeVisible();
  await page.goto("/workspace?start=customer");
  await expect(page.locator(".crumb")).toContainText("Customer workspace");
  await page.goto("/workspace?start=demo");
  await expect(page.locator(".feature")).toContainText(
    "Monthly request allowance reduced",
  );
  await expect(page.locator(".feature")).toContainText("Blocked");
});
