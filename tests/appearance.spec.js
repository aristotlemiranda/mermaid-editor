import { test, expect } from "@playwright/test";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const themes = ["Studio", "Ocean", "Forest", "Sand", "Midnight", "Darcula"];

async function openOffline(page) {
  await page.context().setOffline(true);
  await page.goto(pathToFileURL(resolve("dist/index.html")).href);
  await expect(page.locator("#render-status")).toHaveText("Up to date");
}

async function openProfile(page) {
  const toggle = page.getByRole("button", { name: "User Profile", exact: true });
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  return page.getByRole("region", { name: "User Profile", exact: true });
}

test("page themes style the app without changing diagram content or colors", async ({
  page,
}) => {
  const requests = [];
  page.on("request", (request) => {
    if (/^https?:/.test(request.url())) requests.push(request.url());
  });
  await openOffline(page);
  await page
    .getByRole("combobox", { name: "Diagram theme", exact: true })
    .selectOption("forest");
  await expect(page.locator("#render-status")).toHaveText("Up to date");
  const content = await page.locator(".cm-content").innerText();
  const diagram = await page.locator("#diagram").innerHTML();
  await expect(page.getByRole("combobox", { name: "Page theme", exact: true })).toHaveCount(0);
  const profile = await openProfile(page);
  const menu = profile.getByRole("combobox", { name: "Page theme", exact: true });
  await expect(menu.locator("option")).toHaveText(themes);
  const colors = [];
  for (const theme of themes) {
    await menu.selectOption({ label: theme });
    colors.push(
      await page.evaluate(() =>
        Object.fromEntries(
          [".app-header", ".file-sidebar", ".editor-panel"].map((selector) => [
            selector,
            getComputedStyle(document.querySelector(selector)).backgroundColor,
          ]),
        ),
      ),
    );
    await expect(page.locator(".cm-content")).toHaveText(content, {
      useInnerText: true,
    });
    await expect(page.locator("#theme-select")).toHaveValue("forest");
    expect(await page.locator("#diagram").innerHTML()).toBe(diagram);
  }
  for (const region of [".app-header", ".file-sidebar", ".editor-panel"])
    expect(new Set(colors.map((color) => color[region])).size).toBe(themes.length);
  await page.locator("#help-button").click();
  await expect(profile).toBeHidden();
  const dialogColor = await page
    .locator("#help-dialog")
    .evaluate((element) => getComputedStyle(element).backgroundColor);
  expect(dialogColor).toBe(colors.at(-1)[".app-header"]);
  expect(requests).toEqual([]);
});

test("page theme survives reload and an invalid stored preference falls back to Studio", async ({
  page,
}) => {
  await openOffline(page);
  const profile = await openProfile(page);
  const menu = profile.getByRole("combobox", { name: "Page theme", exact: true });
  await expect(profile).toBeInViewport();
  await expect(profile.getByRole("button", { name: "Sign out" })).toHaveCount(0);
  await menu.selectOption({ label: "Midnight" });
  const background = await page
    .locator(".app-header")
    .evaluate((element) => getComputedStyle(element).backgroundColor);
  await page.reload();
  await openProfile(page);
  await expect(menu).toHaveValue("midnight");
  expect(
    await page
      .locator(".app-header")
      .evaluate((element) => getComputedStyle(element).backgroundColor),
  ).toBe(background);
  await page.evaluate(() =>
    localStorage.setItem("mermaid-studio-page-theme-v1", "unknown"),
  );
  await page.reload();
  await openProfile(page);
  await expect(menu).toHaveValue("studio");
  await expect(page.locator("#render-status")).toHaveText("Up to date");
});

test("page theme menu stays usable on a narrow screen", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await openOffline(page);
  const profile = await openProfile(page);
  const menu = profile.getByRole("combobox", { name: "Page theme", exact: true });
  await expect(menu).toBeInViewport();
  await menu.selectOption({ label: "Ocean" });
  await expect(menu).toHaveValue("ocean");
  await page.keyboard.press("Escape");
  await expect(profile).toBeHidden();
  await expect(page.getByRole("button", { name: "User Profile", exact: true })).toBeFocused();
  const title = await page.locator("#diagram-title").boundingBox();
  expect(title.width).toBeGreaterThan(70);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(320);
  await page.locator("#svg-source-button").click();
  await expect(page.locator("#svg-dialog")).toBeVisible();
});
