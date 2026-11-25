import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  chmodSync, copyFileSync, cpSync, createReadStream, createWriteStream, mkdirSync,
  mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync,
} from "node:fs";
import { basename, join, resolve } from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { fileURLToPath, pathToFileURL } from "node:url";
import { parseArgs } from "node:util";

const root = fileURLToPath(new URL("../", import.meta.url));
const nodeVersion = "24.22.3";
const runtimeChecksums = new Map([
  ["win-x64", "e612af99f626ab415ea225af6bce5c971feb448cb5cae250bb1c3fa50c5f7d9f"],
  ["win-arm64", "b3cc74a295b39d4f273271e96f58c06dd2b35757ca12abec64c7d0598b434f14"],
  ["darwin-x64", "977614af0504c81045e7fd85596dbca0e5f951b96681516dadafedcca8c447f7"],
  ["darwin-arm64", "ff6e17d4874b76d272212b908cc020d6e815fba5a6c7eaaa06add725840307fd"],
  ["linux-x64", "4f2b175a6d53a5c617a80dba2676238a0688cef28c6da4eba35c7d844e66fcfb"],
  ["linux-arm64", "6e51a2ada00f0011cc266f65d98922b403d7ad88f809ca2aa615a5fe1ce6e86c"],
]);
const usage = [
  "Usage: npm run build:bundle -- [--target TARGET] [--data-dir RELATIVE_PATH]",
  `Targets: all, ${[...runtimeChecksums.keys()].join(", ")}. Defaults to the build machine.`,
  "The data directory defaults to data. The launcher is installed inside it.",
].join("\n");

function bundleOptions(args) {
  const { values } = parseArgs({
    args,
    options: {
      help: { type: "boolean", short: "h" },
      target: { type: "string", default: `${process.platform}-${process.arch}`.replace(/^win32-/, "win-") },
      "data-dir": { type: "string", default: "data" },
    },
  });
  if (values.help) return null;

  const target = values.target;
  if (target !== "all" && !runtimeChecksums.has(target))
    throw new Error(`Unsupported target: ${target}`);
  if (process.platform === "win32" && !target.startsWith("win-"))
    throw new Error("Build macOS and Linux archives on macOS or Linux to retain executable permissions.");

  const dataDir = values["data-dir"].replaceAll("\\", "/");
  const parts = dataDir.split("/");
  const conflicts = /^(?:dist|node_modules|package\.json|readme\.txt|runtime|server|server\.mjs|shared|third-party-notices\.txt)$/i;
  const invalidPart = /[<>:"|?*\x00-\x1f]|[. ]$|^(?:CON|CONIN\$|CONOUT\$|PRN|AUX|NUL|COM[1-9¹²³]|LPT[1-9¹²³])(?:\.|$)/i;
  if (conflicts.test(parts[0]) || parts.some((part) => !part || invalidPart.test(part))) {
    throw new Error("--data-dir must be a relative folder path inside the app without reserved names.");
  }
  return { targets: target === "all" ? [...runtimeChecksums.keys()] : [target], dataDir };
}

function run(command, args, cwd) {
  execFileSync(command, args, { cwd, stdio: "inherit" });
}

function runNpm(args, cwd) {
  if (!process.env.npm_execpath) throw new Error("Run this command through npm run build:bundle.");
  run(process.execPath, [process.env.npm_execpath, ...args], cwd);
}

function prepareApp(work) {
  const app = join(work, "app");
  const install = join(work, "install");
  mkdirSync(app);
  mkdirSync(install);
  runNpm(["run", "build", "--", "--outDir", join(app, "dist")], root);

  // Vite embeds the browser dependencies. Only the server needs these packages after extraction.
  const lock = JSON.parse(readFileSync(join(root, "package-lock.json"), "utf8"));
  const { name, version, dependencies } = lock.packages[""];
  const manifest = {
    name, version, type: "module",
    dependencies: { otpauth: dependencies.otpauth, qrcode: dependencies.qrcode },
  };
  lock.packages[""] = { name, version, dependencies: manifest.dependencies };
  writeFileSync(join(install, "package.json"), JSON.stringify(manifest, null, 2));
  writeFileSync(join(install, "package-lock.json"), JSON.stringify(lock));
  runNpm(["ci", "--omit=dev", "--no-bin-links", "--ignore-scripts", "--no-audit", "--no-fund"], install);

  for (const asset of ["server.mjs", "server", "shared", "THIRD-PARTY-NOTICES.txt"])
    cpSync(join(root, asset), join(app, asset), { recursive: true });
  cpSync(join(install, "node_modules"), join(app, "node_modules"), { recursive: true });
  copyFileSync(join(install, "package.json"), join(app, "package.json"));
  return { app, version };
}

async function installRuntime(target, bundle, work) {
  const windows = target.startsWith("win-");
  const extension = windows ? "zip" : target.startsWith("linux-") ? "tar.xz" : "tar.gz";
  const distribution = `node-v${nodeVersion}-${target}`;
  const archive = join(work, `${distribution}.${extension}`);
  const url = `https://nodejs.org/dist/v${nodeVersion}/${basename(archive)}`;
  console.log(`Downloading Node.js ${nodeVersion} for ${target}`);
  const response = await fetch(url, { signal: AbortSignal.timeout(180_000) });
  if (!response.ok) throw new Error(`${url} returned HTTP ${response.status}.`);
  await pipeline(Readable.fromWeb(response.body), createWriteStream(archive));

  const hash = createHash("sha256");
  for await (const chunk of createReadStream(archive)) hash.update(chunk);
  if (hash.digest("hex") !== runtimeChecksums.get(target))
    throw new Error(`SHA-256 verification failed for ${basename(archive)}.`);

  const binary = windows ? "node.exe" : "bin/node";
  const members = [`${distribution}/${binary}`, `${distribution}/LICENSE`];
  if (windows && process.platform === "linux") run("unzip", ["-q", archive, ...members], work);
  else run("tar", ["-xf", archive, ...members], work);
  const runtime = join(bundle, "runtime");
  mkdirSync(runtime);
  const executable = join(runtime, basename(binary));
  copyFileSync(join(work, distribution, binary), executable);
  if (!windows) chmodSync(executable, 0o755);
  copyFileSync(join(work, distribution, "LICENSE"), join(runtime, "LICENSE"));
  rmSync(archive);
  rmSync(join(work, distribution), { recursive: true });
}

export function writeLauncher(bundle, target, dataDir) {
  const parts = dataDir.split("/");
  const directory = join(bundle, ...parts);
  mkdirSync(directory, { recursive: true, mode: 0o700 });
  if (target.startsWith("win-")) {
    const toRoot = "..\\".repeat(parts.length);
    writeFileSync(join(directory, "Start.cmd"), [
      "@echo off",
      "setlocal DisableDelayedExpansion",
      'set "MERMAID_DATA_DIR=%~dp0"',
      `"%~dp0${toRoot}runtime\\node.exe" "%~dp0${toRoot}server.mjs" %*`,
      "",
    ].join("\r\n"));
  } else {
    const toRoot = "../".repeat(parts.length);
    const launcher = target.startsWith("darwin-") ? "Start.command" : "start.sh";
    const launcherPath = join(directory, launcher);
    writeFileSync(launcherPath, [
      "#!/bin/sh",
      'MERMAID_DATA_DIR=$(CDPATH= cd -P -- "$(dirname -- "$0")" && pwd) || exit 1',
      "export MERMAID_DATA_DIR",
      `app_dir=$(CDPATH= cd -- "$MERMAID_DATA_DIR/${toRoot}" && pwd) || exit 1`,
      'exec "$app_dir/runtime/node" "$app_dir/server.mjs" "$@"',
      "",
    ].join("\n"));
    chmodSync(launcherPath, 0o755);
  }
}

async function buildBundles({ targets, dataDir }) {
  const output = join(root, "release");
  mkdirSync(output, { recursive: true });
  const work = mkdtempSync(join(output, ".bundle-"));
  try {
    const { app, version } = prepareApp(work);
    for (const target of targets) {
      const name = `mermaid-code2graph-${version}-${target}`;
      const bundle = join(work, name);
      cpSync(app, bundle, { recursive: true });
      await installRuntime(target, bundle, work);
      writeLauncher(bundle, target, dataDir);
      writeFileSync(join(bundle, "README.txt"), [
        "Mermaid Code2Graph",
        `Run the launcher in "${dataDir}", then open http://127.0.0.1:5173.`,
        "Keep the app in a writable folder on a filesystem that supports hard links.",
        "Stop the service before moving the app folder.",
        "The launcher folder holds your workspace, account settings, and audit log.",
        "For initial administrator setup, open http://127.0.0.1:5173/admin/login.",
        "",
      ].join("\n"));
      const linux = target.startsWith("linux-");
      const archive = `${name}.${linux ? "tar.gz" : "zip"}`;
      if (linux) run("tar", ["-czf", archive, name], work);
      else if (process.platform === "linux") run("zip", ["-q", "-r", archive, name], work);
      else run("tar", ["-caf", archive, name], work);
      renameSync(join(work, archive), join(output, archive));
      rmSync(bundle, { recursive: true });
      console.log(`Built release/${archive}`);
    }
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  let options;
  try {
    options = bundleOptions(process.argv.slice(2));
  } catch (error) {
    console.error(error.message);
    console.error(usage);
    process.exitCode = 1;
  }

  if (options === null) console.log(usage);
  if (options) {
    try {
      await buildBundles(options);
    } catch (error) {
      console.error(`Bundle build failed: ${error.message}`);
      process.exitCode = 1;
    }
  }
}
