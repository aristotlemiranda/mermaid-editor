import { test, expect } from "@playwright/test";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

async function openOffline(page) {
  await page.context().setOffline(true);
  await page.goto(pathToFileURL(resolve("dist/index.html")).href);
  await expect(page.locator("#render-status")).toHaveText("Up to date");
}

test("grid control visibly removes and restores dots from the canvas", async ({
  page,
}) => {
  await openOffline(page);
  const canvas = page.locator("#preview-canvas");
  const button = page.getByRole("button", {
    name: "Toggle canvas grid",
    exact: true,
  });
  expect(
    await canvas.evaluate(
      (element) => getComputedStyle(element).backgroundImage,
    ),
  ).toContain("radial-gradient");
  const before = await canvas.screenshot();
  await button.click();
  await expect(button).toHaveAttribute("aria-pressed", "false");
  expect(
    await canvas.evaluate(
      (element) => getComputedStyle(element).backgroundImage,
    ),
  ).toBe("none");
  expect(await canvas.screenshot()).not.toEqual(before);
  await button.click();
  await expect(button).toHaveAttribute("aria-pressed", "true");
  expect(
    await canvas.evaluate(
      (element) => getComputedStyle(element).backgroundImage,
    ),
  ).toContain("radial-gradient");
});

test("fit control restores a zoomed diagram to visible canvas bounds", async ({
  page,
}) => {
  await openOffline(page);
  const svg = page.locator("#diagram svg");
  const fitted = await svg.boundingBox();
  for (let index = 0; index < 4; index++)
    await page.getByRole("button", { name: "Zoom in", exact: true }).click();
  await expect(page.locator("#zoom-value")).toHaveText("200%");
  expect((await svg.boundingBox()).width).toBeGreaterThan(fitted.width * 1.8);
  await page.getByRole("button", { name: "Fit diagram", exact: true }).click();
  await expect(page.locator("#zoom-value")).toHaveText("100%");
  expect((await svg.boundingBox()).width).toBeCloseTo(fitted.width, 0);
  await expect(svg).toBeInViewport({ ratio: 0.95 });
});

test("expand preview grows the canvas and escape restores it", async ({
  page,
}) => {
  await openOffline(page);
  const panel = page.locator(".preview-panel");
  const before = await panel.boundingBox();
  await page
    .getByRole("button", { name: "Expand preview", exact: true })
    .click();
  const expanded = await panel.boundingBox();
  expect(expanded.width).toBeGreaterThan(before.width + 200);
  expect(expanded.x).toBeLessThan(30);
  await page.keyboard.press("Escape");
  expect((await panel.boundingBox()).width).toBeCloseTo(before.width, 0);
});
