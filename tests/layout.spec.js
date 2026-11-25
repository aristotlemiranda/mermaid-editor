import { test, expect } from "@playwright/test";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const artifact = pathToFileURL(resolve("dist/index.html")).href;

async function openOffline(page) {
  await page.context().setOffline(true);
  await page.goto(artifact);
  await expect(page.locator("#render-status")).toHaveText("Up to date");
}

test("dragging the divider adjusts editor and preview widths without changing code", async ({
  page,
}) => {
  await openOffline(page);
  const editor = page.locator(".editor-panel");
  const preview = page.locator(".preview-panel");
  const beforeEditor = await editor.boundingBox();
  const beforePreview = await preview.boundingBox();
  const source = await page.locator(".cm-content").innerText();
  const divider = page.getByRole("separator", {
    name: "Resize editor and preview",
  });
  const handle = await divider.boundingBox();
  await page.mouse.move(
    handle.x + handle.width / 2,
    handle.y + handle.height / 2,
  );
  await page.mouse.down();
  await page.mouse.move(handle.x + 140, handle.y + handle.height / 2, {
    steps: 8,
  });
  await page.mouse.up();
  expect((await editor.boundingBox()).width).toBeGreaterThan(
    beforeEditor.width + 90,
  );
  expect((await preview.boundingBox()).width).toBeLessThan(
    beforePreview.width - 90,
  );
  await expect(page.locator(".cm-content")).toHaveText(source, {
    useInnerText: true,
  });
  await divider.focus();
  const expandedWidth = (await editor.boundingBox()).width;
  await page.keyboard.press("ArrowLeft");
  expect((await editor.boundingBox()).width).toBeLessThan(expandedWidth);
  const rememberedWidth = (await editor.boundingBox()).width;
  await page.reload();
  await expect(page.locator("#render-status")).toHaveText("Up to date");
  expect((await editor.boundingBox()).width).toBeCloseTo(rememberedWidth, 0);
  for (const [key, panel, selector] of [
    ["Home", editor, "#clear-button"],
    ["End", preview, "#svg-source-button"],
  ]) {
    await divider.focus();
    await page.keyboard.press(key);
    const bounds = await panel.boundingBox();
    const button = await page.locator(selector).boundingBox();
    expect(button.x).toBeGreaterThanOrEqual(bounds.x);
    expect(button.x + button.width).toBeLessThanOrEqual(
      bounds.x + bounds.width,
    );
  }
});

test("the sidebar toggle replaces the toolbar Files button and remembers visibility", async ({
  page,
}) => {
  await openOffline(page);
  await expect(
    page.locator(".document-actions").getByText("Files", { exact: true }),
  ).toHaveCount(0);
  const toggle = page.getByRole("button", {
    name: "Toggle file sidebar",
    exact: true,
  });
  const before = await page.locator(".preview-panel").boundingBox();
  await toggle.click();
  await expect(page.locator("#file-browser")).toBeHidden();
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  expect(
    (await page.locator(".preview-panel").boundingBox()).width,
  ).toBeGreaterThan(before.width + 70);
  await page.reload();
  await expect(page.locator("#render-status")).toHaveText("Up to date");
  await expect(page.locator("#file-browser")).toBeHidden();
  await toggle.click();
  await expect(page.locator("#file-browser")).toBeVisible();
});

test("the file panel collapses left into an IDE rail and reopens from its folder icon", async ({
  page,
}) => {
  await openOffline(page);
  const rail = page.locator(".files-rail");
  const sidebar = page.locator("#file-browser");
  const railButton = page.getByRole("button", {
    name: "Toggle file sidebar",
    exact: true,
  });
  const collapse = page.getByRole("button", {
    name: "Collapse file folders",
    exact: true,
  });
  const railBounds = await rail.boundingBox();
  const sidebarBounds = await sidebar.boundingBox();
  expect(sidebarBounds.x).toBeCloseTo(railBounds.x + railBounds.width, 0);
  await collapse.click();
  await expect(sidebar).toBeHidden();
  await expect(railButton).toBeVisible();
  await expect(railButton).toHaveAttribute("aria-expanded", "false");
  const editorBounds = await page.locator(".editor-panel").boundingBox();
  expect(editorBounds.x).toBeCloseTo(railBounds.x + railBounds.width, 0);
  await railButton.click();
  await expect(sidebar).toBeVisible();
  await expect(railButton).toHaveAttribute("aria-expanded", "true");
  await page.setViewportSize({ width: 390, height: 844 });
  expect(
    (await page.locator("#diagram-title").boundingBox()).width,
  ).toBeGreaterThan(100);
  await collapse.click();
  await expect(sidebar).toBeHidden();
  await expect(railButton).toBeVisible();
  await expect(page.locator("#split-divider")).toBeHidden();
  await railButton.click();
  await expect(sidebar).toBeVisible();
});
