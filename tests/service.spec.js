import { test, expect } from "./service-fixture.js";

test("local service renders typed code and exports the preview", async ({
  page,
}, testInfo) => {
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error")
      errors.push(
        message.text().replace(/([?&]token=)[^'"\s]+/g, "$1[redacted]"),
      );
  });
  try {
    await page.goto("/");
    await expect(page.locator("#render-status")).toHaveText("Up to date");
    const layout = await page.evaluate(() =>
      Object.fromEntries(
        [
          ".split-workspace",
          ".preview-panel",
          "#preview-canvas",
          "#diagram-stage",
          "#diagram svg",
        ].map((selector) => {
          const element = document.querySelector(selector);
          const rect = element.getBoundingClientRect();
          return [
            selector,
            {
              x: rect.x,
              y: rect.y,
              width: rect.width,
              height: rect.height,
              style: element.getAttribute("style"),
            },
          ];
        }),
      ),
    );
    await expect(page.locator("#diagram svg")).toBeInViewport({ ratio: 0.95 });
    expect(layout["#diagram svg"].width).toBeGreaterThan(100);
    expect(layout["#diagram svg"].height).toBeGreaterThan(100);
    await page
      .locator(".cm-content")
      .fill("flowchart LR\n A[Service input] --> B[Rendered preview]");
    await expect(page.locator("#diagram svg")).toContainText(
      /Rendered\s*preview/,
    );
    await expect(page.locator("#render-status")).toHaveText("Up to date");
    await expect(page.locator("#diagram svg")).toBeInViewport({ ratio: 0.95 });
    await page.locator("#download-button").click();
    const downloadEvent = page.waitForEvent("download");
    await page.locator("#confirm-export").click();
    expect((await downloadEvent).suggestedFilename()).toMatch(/\.png$/);
  } finally {
    await testInfo.attach("service-browser-errors", {
      body: JSON.stringify(errors, null, 2),
      contentType: "application/json",
    });
  }
});

test("normal preview remains visible in a shorter desktop window", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 500 });
  await page.goto("/");
  await expect(page.locator("#render-status")).toHaveText("Up to date");
  await page
    .locator(".cm-content")
    .fill("flowchart LR\n A[Input] --> B[Preview]");
  await expect(page.locator("#diagram svg")).toContainText("Preview");
  await expect(page.locator("#render-status")).toHaveText("Up to date");
  await page.locator("#diagram-title").click();
  await expect(page.locator("#diagram svg")).toBeInViewport({ ratio: 0.9 });
});

test("workpad fills at least 80 percent of the viewport and stays centered", async ({
  page,
}) => {
  for (const [width, height] of [
    [1280, 500],
    [1440, 900],
    [2560, 1440],
    [390, 844],
  ]) {
    await page.setViewportSize({ width, height });
    await page.goto("/");
    await expect(page.locator("#render-status")).toHaveText("Up to date");
    const box = await page.locator(".workspace").boundingBox();
    const main = await page.locator("main").boundingBox();
    expect(
      box.width,
      `${width}×${height} workspace width`,
    ).toBeGreaterThanOrEqual(width * 0.8);
    expect(
      box.height,
      `${width}×${height} workspace height`,
    ).toBeGreaterThanOrEqual(height * 0.8);
    expect(
      box.width * box.height,
      `${width}×${height} workspace area`,
    ).toBeGreaterThanOrEqual(width * height * 0.8);
    expect(
      box.y + box.height,
      "Workspace stays inside the window",
    ).toBeLessThanOrEqual(height);
    expect(Math.abs(box.x + box.width / 2 - width / 2)).toBeLessThan(1);
    expect(
      Math.abs(box.y + box.height / 2 - (main.y + main.height / 2)),
    ).toBeLessThan(1);
    await expect(page.locator("#diagram svg")).toBeInViewport({ ratio: 0.95 });
  }
});
