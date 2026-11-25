import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const artifact = pathToFileURL(resolve("dist/index.html")).href;

async function openOffline(page) {
  await page.context().setOffline(true);
  await page.goto(artifact);
  await expect(page.locator("#render-status")).toHaveText("Up to date");
}

async function inspectSvg(page, source) {
  return page.evaluate((xml) => {
    const doc = new DOMParser().parseFromString(xml, "image/svg+xml");
    const svg = doc.documentElement;
    return {
      errors: doc.querySelectorAll("parsererror").length,
      tag: svg.localName,
      namespace: svg.namespaceURI,
      width: Number(svg.getAttribute("width")),
      height: Number(svg.getAttribute("height")),
      text: svg.textContent,
    };
  }, source);
}

test("downloads a complete scalable SVG offline", async ({ page }) => {
  await openOffline(page);
  await page.locator("#download-button").click();
  await page.getByRole("radio", { name: "SVG", exact: true }).check();
  await expect(page.locator("#export-scale")).toBeDisabled();
  await page.locator("#export-filename").fill("vector-diagram.svg");
  const downloadEvent = page.waitForEvent("download");
  await page.locator("#confirm-export").click();
  const download = await downloadEvent;
  expect(download.suggestedFilename()).toBe("vector-diagram.svg");
  const svg = await inspectSvg(
    page,
    readFileSync(await download.path(), "utf8"),
  );
  expect(svg).toMatchObject({
    errors: 0,
    tag: "svg",
    namespace: "http://www.w3.org/2000/svg",
  });
  expect(svg.width).toBeGreaterThan(100);
  expect(svg.height).toBeGreaterThan(100);
  expect(svg.text).toContain("A bright idea");
});

test("shows SVG code and downloads exactly that markup", async ({ page }) => {
  await openOffline(page);
  await page.locator("#svg-source-button").click();
  await expect(page.locator("#svg-dialog")).toBeVisible();
  const source = await page
    .getByRole("textbox", { name: "SVG code", exact: true })
    .inputValue();
  const dimensions = await page
    .locator("#svg-code")
    .evaluate((element) => ({
      content: element.scrollWidth,
      visible: element.clientWidth,
    }));
  expect(dimensions.content).toBeLessThanOrEqual(dimensions.visible + 1);
  expect((await inspectSvg(page, source)).errors).toBe(0);
  await expect(
    page.getByRole("textbox", { name: "SVG code", exact: true }),
  ).not.toBeEditable();
  const downloadEvent = page.waitForEvent("download");
  await page.locator("#svg-download-button").click();
  const download = await downloadEvent;
  expect(readFileSync(await download.path(), "utf8")).toBe(source);
  await page
    .getByRole("button", { name: "Close SVG code", exact: true })
    .click();
  await page.locator(".cm-content").fill("flowchart LR\n A[Broken");
  await expect(page.locator("#svg-source-button")).toBeDisabled();
});

test("SVG background can be transparent or match the dark theme", async ({
  page,
}) => {
  await openOffline(page);
  await page.locator("#theme-select").selectOption("dark");
  await expect(page.locator("#render-status")).toHaveText("Up to date");
  for (const transparent of [false, true]) {
    await page.locator("#download-button").click();
    await page.getByRole("radio", { name: "SVG", exact: true }).check();
    await page.locator("#transparent-background").setChecked(transparent);
    const downloadEvent = page.waitForEvent("download");
    await page.locator("#confirm-export").click();
    const source = readFileSync(await (await downloadEvent).path(), "utf8");
    const pixel = await page.evaluate(async (xml) => {
      const image = new Image();
      image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(xml)}`;
      await image.decode();
      const canvas = document.createElement("canvas");
      canvas.width = image.width;
      canvas.height = image.height;
      const context = canvas.getContext("2d");
      context.drawImage(image, 0, 0);
      return [...context.getImageData(2, 2, 1, 1).data];
    }, source);
    if (transparent) expect(pixel[3]).toBe(0);
    else {
      expect(pixel[3]).toBe(255);
      expect(pixel[0]).toBeLessThan(80);
    }
  }
});

test("SVG code controls fit a narrow screen", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await openOffline(page);
  await page.locator("#svg-source-button").click({ timeout: 3000 });
  await expect(page.locator("#svg-dialog")).toBeVisible();
  await expect(page.locator("#svg-download-button")).toBeInViewport({
    ratio: 0.99,
  });
  await expect(page.locator("#svg-copy-button")).toBeInViewport({
    ratio: 0.99,
  });
});
