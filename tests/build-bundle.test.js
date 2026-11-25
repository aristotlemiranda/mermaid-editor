import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const script = fileURLToPath(new URL("../scripts/build-bundle.mjs", import.meta.url));

function runBundle(...args) {
  return spawnSync(process.execPath, [script, ...args], { encoding: "utf8" });
}

test("the build command documents all six platform and architecture targets", () => {
  const result = runBundle("--help");
  assert.equal(result.status, 0, result.stderr);
  for (const target of ["win-x64", "win-arm64", "darwin-x64", "darwin-arm64", "linux-x64", "linux-arm64", "all"]) {
    assert.ok(result.stdout.includes(target), `Missing ${target} in help`);
  }
  assert.match(result.stdout, /--data-dir/);
});

test("invalid targets and extra arguments fail before packaging starts", () => {
  for (const args of [["--target", "win-ia32"], ["--target"], ["--target", "all", "extra"]]) {
    const result = runBundle(...args);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /Usage: npm run build:bundle/);
    assert.equal(result.stdout, "");
  }
});

test("unsafe or conflicting data paths are rejected before packaging starts", () => {
  for (const directory of ["../shared", "/tmp/data", "C:\\data", "Dist/private", "data/../logs", "data/CON"]) {
    const result = runBundle("--data-dir", directory);
    assert.equal(result.status, 1, directory);
    assert.match(result.stderr, /--data-dir/, directory);
    assert.equal(result.stdout, "", directory);
  }
});

test("the launcher uses its own nested data folder and forwards server arguments", { skip: process.platform === "win32" }, async (t) => {
  const { writeLauncher } = await import("../scripts/build-bundle.mjs");
  const temporary = mkdtempSync(join(tmpdir(), "mermaid-bundle-test-"));
  t.after(() => rmSync(temporary, { recursive: true, force: true }));

  const bundle = join(realpathSync(temporary), "app with spaces");
  mkdirSync(join(bundle, "runtime"), { recursive: true });
  writeFileSync(join(bundle, "runtime", "node"), '#!/bin/sh\nprintf "%s\\n" "$MERMAID_DATA_DIR" "$@"\n', { mode: 0o755 });
  writeLauncher(bundle, "linux-x64", "workspace/my data");

  const directory = join(bundle, "workspace", "my data");
  const linkedDirectory = join(temporary, "linked data");
  symlinkSync(directory, linkedDirectory, "dir");
  const result = spawnSync(join(linkedDirectory, "start.sh"), ["--port", "5175"], {
    cwd: temporary,
    env: { ...process.env, MERMAID_DATA_DIR: "old-data-dir" },
    encoding: "utf8",
  });
  assert.equal(result.status, 0, result.error?.message || result.stderr);
  const [dataDir, entryPoint, ...args] = result.stdout.trim().split("\n");
  assert.equal(dataDir, directory);
  assert.equal(entryPoint, join(bundle, "server.mjs"));
  assert.deepEqual(args, ["--port", "5175"]);
});
