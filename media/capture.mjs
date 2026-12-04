import { chromium } from "playwright";
import { expect } from "@playwright/test";
import { mkdir, readFile, writeFile } from "node:fs/promises";

const origin = process.env.FILM_ORIGIN || "http://127.0.0.1:3100";
if (!["localhost", "127.0.0.1"].includes(new URL(origin).hostname))
  throw Error("Capture uses an isolated local session.");
const assets = "media/composition/assets";
const gallery = "media/gallery";
const footage = ".private/film";
for (const dir of [assets, gallery, footage])
  await mkdir(dir, { recursive: true });
const browser = await chromium.launch({ headless: true });
const viewport = { width: 1440, height: 900 };
const screenshots = [];
const context = await browser.newContext({
  viewport,
  baseURL: origin,
  recordVideo: { dir: footage, size: viewport },
  reducedMotion: "reduce",
});
const page = await context.newPage();
const start = Date.now();
const button = (name) => page.getByRole("button", { name, exact: true });
const heading = (name) => page.getByRole("heading", { name, exact: true });
const panel = (name) =>
  page
    .locator("section.panel")
    .filter({ has: heading(name) })
    .last();
const images = {
  type: "jpeg",
  quality: 91,
  animations: "disabled",
  style: "nextjs-portal{display:none!important}",
};
async function shot(id, subject, full = false) {
  await subject.waitFor({ state: "visible" });
  await subject.scrollIntoViewIfNeeded();
  await page.waitForTimeout(260);
  await subject.screenshot({ ...images, path: assets + "/" + id + ".jpg" });
  if (full)
    await page.screenshot({ ...images, path: gallery + "/" + id + ".jpg" });
  screenshots.push({ id, timeSeconds: (Date.now() - start) / 1000 });
}
try {
  await page.goto("/");
  await page.locator("h1").waitFor();
  await shot("landing", page.locator("main"), true);
  await page.goto("/workspace?start=customer");
  await button("Connections").click();
  await page
    .getByLabel("Manifest JSON")
    .fill(await readFile("public/examples/portfolio.json", "utf8"));
  await shot("manifest", panel("Dependency manifest"));
  await button("Import manifest").click();
  await expect(page.locator(".crumb")).toContainText("Ternworks Studio");
  await button("Overview").click();
  await shot("atlas", panel("Dependency atlas"), true);
  await page.goto("/workspace?start=demo");
  await button("Inspect change").click();
  await shot("notice", panel("Aster Route reaches end of life"), true);
  await button("Interpret notice").click();
  await shot("evidence", panel("Source evidence"), true);
  await button("Overview").click();
  await shot("impact", panel("Dependency atlas"), true);
  await button("Changes").click();
  await button("Generate recovery plans").click();
  await expect(button("Rehearse Bloom Text")).toBeDisabled();
  await shot("candidates", panel("Candidate comparison"), true);
  await button("Rehearse Meridian Bridge").click();
  await expect(page.getByText("Failed", { exact: true })).toBeVisible();
  await page.getByText("Invoice routing", { exact: false }).last().click();
  await shot("failed", panel("Behavioral verification"));
  await page.getByLabel("Inject malformed login response").check();
  await button("Rehearse Relay Standard").click();
  await expect(page.locator("summary .warn")).toHaveCount(1);
  await page.getByText("Credential recovery", { exact: false }).last().click();
  await shot("inject", panel("Behavioral verification"));
  await page.getByLabel("Inject malformed login response").uncheck();
  await button("Rehearse Relay Standard").click();
  await button("Approve rehearsal migration").waitFor();
  const openAssertions = panel("Behavioral verification").locator(
    "details[open] > summary",
  );
  while (await openAssertions.count()) await openAssertions.first().click();
  await shot("pass", panel("Behavioral verification"), true);
  await button("Approve rehearsal migration").click();
  await expect(page.getByText("Verification receipt")).toBeVisible();
  await shot("receipt", panel("Behavioral verification"), true);
  await button("Audit trail").click();
  await shot("audit", panel("Operation history"), true);
  await button("Evaluation lab").click();
  await button("Run evaluation").click();
  await expect(page.getByText(/of \d+ passed/)).toBeVisible();
  await shot("lab", panel("Run the reference suite"), true);
  await page.getByRole("button", { name: "Settings", exact: true }).click();
  await button("Reset workspace").click();
  await expect(heading("Overview")).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ ...images, path: gallery + "/mobile.jpg" });
  const recording = page.video();
  await context.close();
  await recording.saveAs(footage + "/workflow.webm");
  await writeFile(
    footage + "/capture.json",
    JSON.stringify(screenshots, null, 2),
  );
  console.log(
    "Captured " +
      screenshots.length +
      " product states plus mobile gallery and full walkthrough recording.",
  );
} finally {
  await browser.close();
}
