import { test, expect } from "@playwright/test";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const artifact = resolve("dist/index.html");
const fileUrl = pathToFileURL(artifact).href;

async function openOffline(page) {
  await page.context().setOffline(true);
  await page.goto(fileUrl);
  await expect(page.locator("#render-status")).toHaveText("Up to date");
}

async function setCode(page, code) {
  await page.locator(".cm-content").fill(code);
}

test("distributes one self-contained HTML file", async () => {
  expect(
    existsSync(artifact),
    "Build must produce the standalone HTML application",
  ).toBe(true);
  const html = readFileSync(artifact, "utf8");
  expect(html).not.toMatch(
    /<(?:script|link)[^>]+(?:src|href)=["'](?:https?:|\/assets)/i,
  );
});

test("opens directly from disk offline and renders edits", async ({ page }) => {
  const requests = [];
  page.on("request", (request) => {
    if (/^https?:/.test(request.url())) requests.push(request.url());
  });
  await openOffline(page);
  await expect(page).toHaveTitle("Mermaid Code2Graph");
  const brand = page.getByRole("link", { name: "Mermaid Code2Graph home" });
  await expect(brand.locator("img")).toHaveJSProperty("naturalWidth", 128);
  await expect(brand.locator("strong")).toHaveText(["C", "2", "G"]);
  await setCode(
    page,
    "flowchart LR\n  A[Offline input] --> B{Valid code?}\n  B -->|Yes| C[Rendered locally]",
  );
  await expect(page.locator("#diagram svg")).toContainText("Rendered locally");
  await expect(page.locator("#render-status")).toHaveText("Up to date");
  expect(requests).toEqual([]);
});

test("reports invalid and empty input and prevents stale downloads", async ({
  page,
}) => {
  await openOffline(page);
  await setCode(page, "flowchart LR\n A[Broken");
  await expect(page.locator("#error-panel")).toBeVisible();
  await expect(page.locator("#download-button")).toBeDisabled();
  await setCode(page, "");
  await expect(page.locator("#empty-state")).toBeVisible();
  await expect(page.locator("#diagram svg")).toHaveCount(0);
  await setCode(page, "flowchart LR\n A[Fixed] --> B[Ready]");
  await expect(page.locator("#error-panel")).toBeHidden();
  await expect(page.locator("#download-button")).toBeEnabled();
});

test("manual rendering never exports a previous revision", async ({ page }) => {
  await openOffline(page);
  await page.locator("#auto-render").uncheck();
  await setCode(page, "flowchart LR\n A[New revision] --> B[Manual render]");
  await expect(page.locator("#render-status")).toHaveText("Changes pending");
  await expect(page.locator("#download-button")).toBeDisabled();
  await page.locator("#render-button").click();
  await expect(page.locator("#diagram svg")).toContainText("Manual render");
  await expect(page.locator("#download-button")).toBeEnabled();
});

test("clear shortcut empties the editor and preview and can be undone", async ({
  page,
}) => {
  await openOffline(page);
  const original = await page.locator(".cm-content").innerText();
  await page.getByRole("button", { name: "Clear editor", exact: true }).click();
  const toast = page.getByRole("status").filter({ hasText: "Editor cleared." });
  await expect(toast).toBeVisible();
  expect((await toast.boundingBox()).y).toBeLessThan(48);
  await page.setViewportSize({ width: 390, height: 844 });
  const mobileToast = await toast.boundingBox();
  expect(mobileToast.y).toBeLessThan(48);
  expect(mobileToast.x).toBeGreaterThanOrEqual(0);
  expect(mobileToast.x + mobileToast.width).toBeLessThanOrEqual(390);
  await expect(page.locator(".cm-content")).toHaveText("");
  await expect(page.locator("#diagram > svg")).toHaveCount(0);
  await expect(page.locator("#render-status")).toHaveText("Waiting for code");
  await expect(page.locator("#download-button")).toBeDisabled();
  await expect(
    page.getByRole("button", { name: "Clear editor", exact: true }),
  ).toBeDisabled();
  await page.keyboard.press("ControlOrMeta+z");
  await expect(page.locator(".cm-content")).toHaveText(original, {
    useInnerText: true,
  });
  await expect(page.locator("#render-status")).toHaveText("Up to date");
  await expect(page.locator("#download-button")).toBeEnabled();
});

test("exports real PNG, JPG, and PDF files offline", async ({ page }) => {
  await openOffline(page);
  for (const [format, extension, signature] of [
    ["PNG", "png", "89504e470d0a1a0a"],
    ["JPG", "jpg", "ffd8ff"],
    ["PDF", "pdf", "25504446"],
  ]) {
    await page.locator("#download-button").click();
    await page.getByRole("radio", { name: format, exact: true }).check();
    await page.locator("#export-filename").fill("offline-test");
    const downloadEvent = page.waitForEvent("download");
    await page.locator("#confirm-export").click();
    const download = await downloadEvent;
    expect(download.suggestedFilename()).toBe(`offline-test.${extension}`);
    const bytes = readFileSync(await download.path());
    expect(bytes.subarray(0, signature.length / 2).toString("hex")).toBe(
      signature,
    );
    expect(bytes.length).toBeGreaterThan(2000);
    if (format === "PNG") {
      expect(bytes.readUInt32BE(16)).toBeGreaterThan(200);
      expect(bytes.readUInt32BE(20)).toBeGreaterThan(200);
    }
  }
});

test("renders all included diagram examples and contains labels", async ({
  page,
}) => {
  await openOffline(page);
  for (const sample of [
    "sequence",
    "class",
    "state",
    "er",
    "gantt",
    "flowchart",
  ]) {
    await page.locator("#example-select").selectOption(sample);
    await expect(page.locator("#render-status")).toHaveText("Up to date");
    await expect(page.locator("#diagram svg")).toBeVisible();
    await expect(page.locator("#error-panel")).toBeHidden();
  }
  const overflow = await page.locator("#diagram svg").evaluate((svg) => {
    const bounds = svg.viewBox.baseVal;
    return [...svg.querySelectorAll("text")]
      .filter((text) => {
        const box = text.getBBox();
        const matrix = text.getCTM();
        const svgMatrix = svg.getCTM().inverse();
        return [
          [box.x, box.y],
          [box.x + box.width, box.y + box.height],
        ].some(([x, y]) => {
          const point = new DOMPoint(x, y)
            .matrixTransform(matrix)
            .matrixTransform(svgMatrix);
          return (
            point.x < bounds.x - 2 ||
            point.y < bounds.y - 2 ||
            point.x > bounds.x + bounds.width + 2 ||
            point.y > bounds.y + bounds.height + 2
          );
        });
      })
      .map((text) => text.textContent);
  });
  expect(overflow).toEqual([]);
});

test("fits a mobile screen and renders text with special characters", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openOffline(page);
  await setCode(page, 'flowchart TD\n A["Café & tea"] --> B["A < B"]');
  await expect(page.locator("#diagram svg")).toContainText("Café & tea");
  await expect(page.locator("#render-status")).toHaveText("Up to date");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});

test("exports special characters and directive-based labels without canvas failures", async ({
  page,
}) => {
  await openOffline(page);
  await setCode(
    page,
    '%%{init: {"flowchart": {"htmlLabels": true}}}%%\nflowchart LR\n A["Café & tea"] --> B["A < B"]',
  );
  await expect(page.locator("#render-status")).toHaveText("Up to date");
  await page.locator("#download-button").click();
  const downloadEvent = page.waitForEvent("download");
  await page.locator("#confirm-export").click();
  const download = await downloadEvent;
  const bytes = readFileSync(await download.path());
  const coloredPixels = await page.evaluate(async (base64) => {
    const image = new Image();
    image.src = `data:image/png;base64,${base64}`;
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = image.width;
    canvas.height = image.height;
    const context = canvas.getContext("2d");
    context.drawImage(image, 0, 0);
    const pixels = context.getImageData(0, 0, image.width, image.height).data;
    let colored = 0;
    for (let i = 0; i < pixels.length; i += 4) {
      if (
        pixels[i + 3] &&
        (pixels[i] < 200 || pixels[i + 1] < 200 || pixels[i + 2] < 200)
      )
        colored++;
    }
    return colored;
  }, bytes.toString("base64"));
  expect(coloredPixels).toBeGreaterThan(300);
});

test("rapid edits keep the latest preview and long labels inside shapes", async ({
  page,
}) => {
  await openOffline(page);
  await setCode(page, "sequenceDiagram\n A->>B: Previous revision");
  await page.locator("#render-button").click();
  await setCode(
    page,
    'flowchart LR\n A["A rectangle with a longer label that should wrap"] --> B{"A decision with enough room for its complete label?"}\n B --> C["The final revision"]',
  );
  await expect(page.locator("#diagram svg")).toContainText(
    /The final\s*revision/,
  );
  await expect(page.locator("#diagram svg")).not.toContainText(
    "Previous revision",
  );
  await expect(page.locator("#render-status")).toHaveText("Up to date");
  const outsideNodes = await page.locator("#diagram svg").evaluate((svg) =>
    [...svg.querySelectorAll("g.node")]
      .filter((node) => {
        const label = node.querySelector(".label");
        const shape = node.querySelector(
          "rect, polygon, path, circle, ellipse",
        );
        if (!label || !shape) return false;
        const a = label.getBoundingClientRect();
        const b = shape.getBoundingClientRect();
        return (
          a.left < b.left - 1 ||
          a.right > b.right + 1 ||
          a.top < b.top - 1 ||
          a.bottom > b.bottom + 1
        );
      })
      .map((node) => node.textContent),
  );
  expect(outsideNodes).toEqual([]);
});

test("all themes render offline and the workspace can expand", async ({
  page,
}) => {
  await openOffline(page);
  for (const theme of ["default", "forest", "dark", "studio"]) {
    await page.locator("#theme-select").selectOption(theme);
    await expect(page.locator("#render-status")).toHaveText("Up to date");
    await expect(page.locator("#error-panel")).toBeHidden();
  }
  await page.locator("#fullscreen-button").click();
  await expect(page.locator(".preview-panel")).toHaveClass(/expanded/);
  await page.keyboard.press("Escape");
  await expect(page.locator(".preview-panel")).not.toHaveClass(/expanded/);
  await page.screenshot({ path: "test-results/desktop.png", fullPage: true });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: "test-results/mobile.png", fullPage: true });
});

test("PNG transparency and dark exports preserve their backgrounds", async ({
  page,
}) => {
  await openOffline(page);
  for (const theme of ["studio", "dark"]) {
    await page.locator("#theme-select").selectOption(theme);
    await expect(page.locator("#render-status")).toHaveText("Up to date");
    await page.locator("#download-button").click();
    await page
      .locator("#transparent-background")
      .setChecked(theme === "studio");
    const downloadEvent = page.waitForEvent("download");
    await page.locator("#confirm-export").click();
    const bytes = readFileSync(await (await downloadEvent).path());
    const pixel = await page.evaluate(async (base64) => {
      const image = new Image();
      image.src = `data:image/png;base64,${base64}`;
      await image.decode();
      const canvas = document.createElement("canvas");
      canvas.width = image.width;
      canvas.height = image.height;
      const context = canvas.getContext("2d");
      context.drawImage(image, 0, 0);
      return [...context.getImageData(0, 0, 1, 1).data];
    }, bytes.toString("base64"));
    if (theme === "studio") expect(pixel[3]).toBe(0);
    else {
      expect(pixel[3]).toBe(255);
      expect(pixel[0]).toBeLessThan(80);
    }
  }
});
