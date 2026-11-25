import { defineConfig } from "@playwright/test";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const workspaceData = mkdtempSync(join(tmpdir(), "mermaid-workspace-tests-"));

export default defineConfig({
  testDir: "./tests",
  testMatch: "**/*.spec.js",
  fullyParallel: false,
  workers: 1,
  timeout: 30_000,
  webServer: {
    command: "node server.mjs --port 5174",
    url: "http://127.0.0.1:5174/login",
    reuseExistingServer: false,
    env: { MERMAID_DATA_DIR: workspaceData },
  },
  use: {
    baseURL: "http://127.0.0.1:5174",
    viewport: { width: 1440, height: 1000 },
    acceptDownloads: true,
  },
  projects: [
    { name: "chrome", use: { browserName: "chromium", channel: "chrome" } },
    { name: "webkit", use: { browserName: "webkit" } },
  ],
});
