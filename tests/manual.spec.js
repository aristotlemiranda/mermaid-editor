import { test, expect } from "@playwright/test";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import mermaid from "mermaid";

const artifact = pathToFileURL(resolve("dist/index.html")).href;
const guidePath = resolve("docs/mermaid-diagram-guide.md");

test("reference examples cover every bundled diagram family", () => {
  const source = readFileSync(guidePath, "utf8");
  const examples = [...source.matchAll(/```mermaid\s*\n([\s\S]*?)```/g)].map(
    (match) => match[1].trim(),
  );
  mermaid.initialize({ startOnLoad: false });
  const covered = new Set(
    examples.map((code) =>
      mermaid.detectType(
        code
          .replace(/^---\s*\n[\s\S]*?\n---\s*\n/, "")
          .replace(/^\s*%%.*$/gm, ""),
      ),
    ),
  );
  const internalOrUnavailable = new Set(["error", "---"]);
  const missing = mermaid
    .getRegisteredDiagramsMetadata()
    .map((entry) => entry.id)
    .filter((id) => !internalOrUnavailable.has(id) && !covered.has(id));
  expect(missing, "Every available family needs a complete example").toEqual(
    [],
  );
  for (const view of [
    "C4Context",
    "C4Container",
    "C4Component",
    "C4Dynamic",
    "C4Deployment",
  ]) {
    expect(
      examples.some((code) => code.startsWith(view)),
      `C4 view ${view}`,
    ).toBe(true);
  }
});

test("diagram manual is available and searchable entirely offline", async ({
  page,
}, testInfo) => {
  const requests = [];
  page.on("request", (request) => {
    if (/^https?:/.test(request.url())) requests.push(request.url());
  });
  await page.context().setOffline(true);
  await page.goto(artifact);
  await page
    .getByRole("button", { name: "Diagram manual", exact: true })
    .click();
  await expect(page.locator("#manual-dialog")).toBeVisible();
  await expect(page.locator("#manual-content")).toContainText(
    "railroad-abnf-beta",
  );
  await expect(page.locator("#manual-content")).toContainText("agentflow-beta");
  await expect(page.locator("#manual-content")).toContainText("C4Deployment");
  expect(
    await page.locator("#manual-content h2").count(),
  ).toBeGreaterThanOrEqual(36);
  await page
    .getByRole("searchbox", { name: "Search the manual" })
    .fill("quadrant");
  await expect(
    page.locator("#manual-content .manual-section:visible"),
  ).toContainText("quadrantChart");
  await expect(
    page.locator("#manual-content .manual-section:visible"),
  ).not.toContainText("railroad-abnf-beta");
  await page
    .getByRole("searchbox", { name: "Search the manual" })
    .fill("zzzz-no-such-section");
  await expect(page.locator("#manual-no-results")).toBeVisible();
  await page.getByRole("searchbox", { name: "Search the manual" }).fill("");
  await expect(
    page.getByRole("cell", { name: "a | b", exact: true }),
  ).toHaveCount(1);
  await page.getByRole("link", { name: "Railroad PEG", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Railroad PEG", exact: true }),
  ).toBeInViewport();
  await expect(page.locator('#manual-content a[href^="http"]')).toHaveCount(0);
  await page.screenshot({
    path: `test-results/manual-${testInfo.project.name}.png`,
  });
  const downloadEvent = page.waitForEvent("download");
  await page
    .getByRole("button", { name: "Save manual (.md)", exact: true })
    .click();
  const download = await downloadEvent;
  expect(download.suggestedFilename()).toBe("mermaid-diagram-guide.md");
  expect(readFileSync(await download.path(), "utf8")).toContain(
    "railroad-peg-beta",
  );
  expect(requests).toEqual([]);
});

test("every complete manual example renders with the bundled offline engine", async ({
  page,
}) => {
  test.setTimeout(180_000);
  expect(existsSync(guidePath)).toBe(true);
  const source = readFileSync(guidePath, "utf8");
  const examples = [...source.matchAll(/```mermaid\s*\n([\s\S]*?)```/g)].map(
    (match) => match[1].trim(),
  );
  expect(examples.length).toBeGreaterThanOrEqual(40);
  await page.context().setOffline(true);
  await page.goto(artifact);
  await expect(page.locator("#render-status")).toHaveText("Up to date");
  const failures = [];
  for (const [index, code] of examples.entries()) {
    await page.locator(".cm-content").fill(code);
    await page.locator("#render-button").click();
    await expect(page.locator("#render-status")).not.toHaveText(
      /^(Rendering…|Changes pending)$/,
    );
    const status = await page.locator("#render-status").textContent();
    if (status !== "Up to date") {
      failures.push({
        example: index + 1,
        code,
        error: await page.locator("#error-message").textContent(),
      });
    } else {
      await expect(page.locator("#error-panel")).toBeHidden();
      await expect(page.locator("#diagram > svg")).toBeVisible();
    }
    console.log(
      `Manual example ${index + 1}/${examples.length}: ${code.split("\n").find((line) => line.trim() && !line.startsWith("%%"))}`,
    );
  }
  expect(failures, "All complete manual examples must render").toEqual([]);
});

test("syntax reference remains readable on a mobile screen offline", async ({
  page,
}, testInfo) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.context().setOffline(true);
  await page.goto(artifact);
  await page
    .getByRole("button", { name: "Diagram manual", exact: true })
    .click();
  await page
    .getByRole("searchbox", { name: "Search the manual" })
    .fill("railroad abnf");
  await expect(
    page.getByRole("heading", { name: "Railroad ABNF", exact: true }),
  ).toBeVisible();
  const box = await page.locator("#manual-dialog").boundingBox();
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(390);
  expect(box.y + box.height).toBeLessThanOrEqual(844);
  await page.screenshot({
    path: `test-results/manual-mobile-${testInfo.project.name}.png`,
  });
});
