import { test, expect } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { verifyCertificate } from "../../lib/compiler/certificate";
for (const width of [375, 1440])
  test(
    "ticket migration, keyboard, reload and certificate " + width,
    async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/workspace?start=compiler");
      const button = (name: string) => page.getByRole("button", { name });
      await button("Rehearse migration").focus();
      await page.keyboard.press("Enter");
      await expect(button("Approve sandbox")).toBeVisible();
      await expect(page.locator(".cc-row")).toHaveCount(4);
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
      await button("Approve sandbox").click();
      await expect(button("Restore previous")).toBeVisible();
      await page.reload();
      await button("Route ticket").click();
      await expect(page.locator("output")).toContainText("access");
      await button("Restore previous").click();
      await expect(page.getByText("The old reader is back.")).toBeVisible();
      await page.getByText("Inspect the failure", { exact: false }).click();
      const event = page.waitForEvent("download");
      await button("Download certificate").click();
      const file = await (await event).path();
      expect(
        await verifyCertificate(JSON.parse(readFileSync(file, "utf8"))),
      ).toBe("restored");
    },
  );
test("duplicate opens, stale seal, simultaneous approval and cross-session denial", async ({
  request,
  baseURL,
  playwright,
}) => {
  const url = "/api/workspace?kind=demo",
    headers = { origin: new URL(baseURL!).origin };
  const post = (data: unknown) => request.post(url, { headers, data });
  const data = { type: "open", kind: "demo", requestId: randomUUID() };
  const [a, b] = await Promise.all([post(data), post(data)]);
  const v = await a.json();
  expect(v.id).toBeTruthy();
  expect((await b.json()).id).toBe(v.id);
  const cmd = (version: number, command: unknown) => ({
    workspace: v.id,
    version,
    operation: randomUUID(),
    command,
  });
  const c = await (await post(cmd(0, { type: "compileTickets" }))).json();
  const approve = cmd(1, {
    type: "applyTickets",
    seal: c.state.certificate.seal,
  });
  const other = await playwright.request.newContext({ baseURL });
  try {
    await other.post(url, {
      headers,
      data: { ...data, requestId: randomUUID() },
    });
    expect((await other.post(url, { headers, data: approve })).status()).toBe(
      401,
    );
  } finally {
    await other.dispose();
  }
  expect(
    (await post(cmd(1, { type: "applyTickets", seal: "0".repeat(64) }))).ok(),
  ).toBe(false);
  const replies = await Promise.all([post(approve), post(approve)]);
  for (const r of replies) expect((await r.json()).version).toBe(2);
  expect((await post({ ...approve, operation: randomUUID() })).status()).toBe(
    409,
  );
});
test("lost open response retries identically and quota denial stops", async ({
  page,
}) => {
  let calls = 0,
    first = "";
  await page.route("**/api/workspace?kind=demo", async (r) => {
    if (r.request().postDataJSON()?.type !== "open") return r.continue();
    calls++;
    if (calls === 1) {
      first = r.request().postData()!;
      return r.fulfill({ status: 503, json: { error: "Transient" } });
    }
    expect(r.request().postData()).toBe(first);
    return r.fulfill({
      status: 429,
      json: { error: "Session creation limit reached." },
    });
  });
  await page.goto("/workspace?start=compiler");
  await expect(page.getByText("Session creation limit reached.")).toBeVisible({
    timeout: 10000,
  });
  expect(calls).toBe(2);
  await page.unrouteAll();
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(
    page.getByRole("button", { name: "Rehearse migration" }),
  ).toBeVisible();
});
