import assert from "node:assert/strict";
import { once } from "node:events";
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { request } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { createWorkspaceServer } from "../server/app.js";

async function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), "mermaid-server-"));
  const distDir = join(root, "dist");
  mkdirSync(distDir);
  writeFileSync(
    join(distDir, "index.html"),
    "<!doctype html><title>Local workspace</title>",
  );
  const server = createWorkspaceServer({
    dataDir: join(root, "data"),
    distDir,
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(async () => {
    await new Promise((resolve) => server.close(resolve));
    rmSync(root, { recursive: true, force: true });
  });
  const port = server.address().port;
  return { root, server, port, url: `http://127.0.0.1:${port}` };
}

async function json(url, { method = "GET", body, headers = {} } = {}) {
  const response = await fetch(url, {
    method,
    headers: {
      ...(body === undefined ? {} : { "Content-Type": "application/json" }),
      ...headers,
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  return { response, body: await response.json() };
}

test("workspace API returns bounded filtered pages and rejects invalid page values", async (t) => {
  const { root, url } = await fixture(t);
  for (let index = 0; index < 45; index++)
    writeFileSync(
      join(root, "data", "saved", `Item-${String(index).padStart(3, "0")}.mmd`),
      "flowchart LR\n A --> B",
    );
  const page = await json(
    `${url}/api/workspace?savedLimit=10&savedOffset=10&savedQuery=ITEM`,
  );
  assert.equal(page.response.status, 200);
  assert.equal(page.body.saved.length, 10);
  assert.equal(page.body.saved[0].name, "Item-010.mmd");
  assert.equal(page.body.savedCount, 45);
  assert.deepEqual(page.body.savedPage, { offset: 10, limit: 10, total: 45 });
  for (const query of ["savedLimit=101", "draftOffset=-1", "savedLimit=nope"]) {
    const invalidPage = await json(`${url}/api/workspace?${query}`);
    assert.equal(invalidPage.response.status, 400);
    assert.equal(invalidPage.body.code, "INVALID_PAGINATION");
  }
});

function rawRequest(port, path, headers = {}) {
  return new Promise((resolve, reject) => {
    const req = request(
      { hostname: "127.0.0.1", port, path, headers },
      (response) => {
        let body = "";
        response.setEncoding("utf8");
        response.on("data", (chunk) => {
          body += chunk;
        });
        response.on("end", () =>
          resolve({ status: response.statusCode, body: JSON.parse(body) }),
        );
      },
    );
    req.on("error", reject);
    req.end();
  });
}

test("HTTP API creates, edits, saves, and opens actual files", async (t) => {
  const { url } = await fixture(t);
  const created = await json(`${url}/api/drafts`, {
    method: "POST",
    body: { code: "original", title: "First draft" },
  });
  assert.equal(created.response.status, 201);
  const id = created.body.id;
  const edited = await json(`${url}/api/drafts/${id}`, {
    method: "PUT",
    body: { code: "edited", title: "Edited draft" },
  });
  assert.equal(edited.body.code, "edited");
  assert.equal(
    (await json(`${url}/api/drafts/${id}`)).body.title,
    "Edited draft",
  );
  const saved = await json(`${url}/api/drafts/${id}/save`, {
    method: "POST",
    body: { name: "A diagram" },
  });
  assert.equal(saved.response.status, 200);
  assert.equal(saved.body.name, "A diagram.mmd");
  assert.equal(
    (await json(`${url}/api/saved/A%20diagram.mmd`)).body.code,
    "edited",
  );
  const opened = await json(`${url}/api/saved/A%20diagram.mmd/open`, {
    method: "POST",
    body: {},
  });
  assert.equal(opened.body.sourceName, "A diagram.mmd");
  const workspace = await json(`${url}/api/workspace`);
  assert.equal(workspace.body.drafts.length, 1);
  assert.equal(workspace.body.saved.length, 1);
  assert.equal("code" in workspace.body.drafts[0], false);
  assert.equal("hash" in workspace.body.saved[0], false);
});

test("server serves only the app and never exposes data or source files", async (t) => {
  const { url } = await fixture(t);
  await json(`${url}/api/drafts`, {
    method: "POST",
    body: { code: "private diagram" },
  });
  const response = await fetch(url);
  assert.equal(response.status, 200);
  assert.match(await response.text(), /Local workspace/);
  assert.match(response.headers.get("content-type"), /text\/html/);
  for (const path of [
    "/data/saved/private.mmd",
    "/data/drafts",
    "/server.mjs",
    "/src/main.js",
    "/api/unknown",
  ]) {
    const result = await json(`${url}${path}`);
    assert.equal(result.response.status, 404, path);
    assert.equal(result.body.code, "NOT_FOUND");
  }
});

test("Host and Origin validation reject untrusted sites before any mutations", async (t) => {
  const { url, port } = await fixture(t);
  const invalidHost = await rawRequest(port, "/api/workspace", {
    Host: `attacker.example:${port}`,
  });
  assert.equal(invalidHost.status, 400);
  assert.equal(invalidHost.body.code, "INVALID_HOST");
  for (const origin of [
    "https://attacker.example",
    "null",
    `http://127.0.0.1:${port + 1}`,
  ]) {
    const result = await json(`${url}/api/drafts`, {
      method: "POST",
      body: { code: "do not write" },
      headers: { Origin: origin },
    });
    assert.equal(result.response.status, 400);
    assert.equal(result.body.code, "INVALID_ORIGIN");
  }
  const crossSite = await json(`${url}/api/drafts`, {
    method: "POST",
    body: { code: "do not write" },
    headers: { "Sec-Fetch-Site": "cross-site" },
  });
  assert.equal(crossSite.response.status, 400);
  assert.equal((await json(`${url}/api/workspace`)).body.drafts.length, 0);
  assert.equal(
    (
      await json(`${url}/api/drafts`, {
        method: "POST",
        body: { code: "allowed" },
        headers: { Origin: url },
      })
    ).response.status,
    201,
  );
});

test("JSON body boundaries return safe validation errors", async (t) => {
  const { url } = await fixture(t);
  for (const [body, contentType] of [
    ["{broken", "application/json"],
    ["null", "application/json"],
    ["[]", "application/json"],
    ["{}", "text/plain"],
  ]) {
    const response = await fetch(`${url}/api/drafts`, {
      method: "POST",
      body,
      headers: { "Content-Type": contentType },
    });
    assert.equal(response.status, 400);
    assert.equal(typeof (await response.json()).error, "string");
  }
  const oversizedCode = await json(`${url}/api/drafts`, {
    method: "POST",
    body: { code: "x".repeat(50001) },
  });
  assert.equal(oversizedCode.response.status, 400);
  assert.equal(oversizedCode.body.code, "INVALID_CODE");
  const oversizedBody = await json(`${url}/api/drafts`, {
    method: "POST",
    body: { code: "x".repeat(1024 * 1024) },
  });
  assert.equal(oversizedBody.response.status, 400);
  assert.equal(oversizedBody.body.code, "BODY_TOO_LARGE");
  assert.equal((await json(`${url}/api/workspace`)).body.drafts.length, 0);
});

test("API validation and missing files use the specified JSON error shape", async (t) => {
  const { url } = await fixture(t);
  for (const [path, status, code] of [
    ["/api/drafts/not-a-uuid", 400, "INVALID_ID"],
    ["/api/drafts/00000000-0000-4000-8000-000000000000", 404, "NOT_FOUND"],
    ["/api/saved/nested%2Ffile.mmd", 400, "INVALID_NAME"],
    ["/api/saved/Missing.mmd", 404, "NOT_FOUND"],
  ]) {
    const result = await json(`${url}${path}`);
    assert.equal(result.response.status, status);
    assert.deepEqual(Object.keys(result.body).sort(), ["code", "error"]);
    assert.equal(result.body.code, code);
  }
});

test("I/O errors do not reveal paths or diagram contents", async (t) => {
  const { url, root } = await fixture(t);
  const created = await json(`${url}/api/drafts`, {
    method: "POST",
    body: { code: "secret diagram" },
  });
  rmSync(join(root, "data", "saved"), { recursive: true });
  writeFileSync(join(root, "data", "saved"), "unavailable");
  const failed = await json(`${url}/api/drafts/${created.body.id}/save`, {
    method: "POST",
    body: { name: "Example" },
  });
  assert.equal(failed.response.status, 500);
  assert.equal(failed.body.code, "IO_ERROR");
  assert.equal(JSON.stringify(failed.body).includes(root), false);
  assert.equal(JSON.stringify(failed.body).includes("secret diagram"), false);
  assert.equal(
    (await json(`${url}/api/drafts/${created.body.id}`)).body.code,
    "secret diagram",
  );
});
