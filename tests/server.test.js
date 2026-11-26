import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash, X509Certificate } from "node:crypto";
import { once } from "node:events";
import { mkdtempSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { request } from "node:http";
import { request as secureRequest } from "node:https";
import { networkInterfaces, tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { TOTP } from "otpauth";
import { createServer as createViteServer } from "vite";
import { createWorkspaceServer } from "../server/app.js";
import { createAuditStore } from "../server/audit-store.js";
import { createLocalCertificateAuthority } from "../server/tls.js";

async function fixture(t, { now, authenticate = true, initialUsers, sessionHours, networkAccess = false, tls } = {}) {
  const root = mkdtempSync(join(tmpdir(), "mermaid-server-"));
  const distDir = join(root, "dist");
  mkdirSync(distDir);
  writeFileSync(
    join(distDir, "index.html"),
    "<!doctype html><title>Local workspace</title>",
  );
  const dataDir = join(root, "data");
  if (initialUsers) {
    mkdirSync(dataDir);
    writeFileSync(join(dataDir, "users.json"), initialUsers, { mode: 0o600 });
  }
  if (sessionHours !== undefined) {
    mkdirSync(dataDir, { recursive: true });
    writeFileSync(join(dataDir, "session-config.json"), JSON.stringify({
      sessionHours, graceMinutes: 30,
    }));
  }
  const server = createWorkspaceServer({ dataDir, distDir, now, networkAccess, tls });
  server.listen(0, networkAccess ? "0.0.0.0" : "127.0.0.1");
  await once(server, "listening");
  t.after(async () => {
    if (server.listening) await new Promise((resolve) => server.close(resolve));
    rmSync(root, { recursive: true, force: true });
  });
  const port = server.address().port;
  const url = `${tls ? "https" : "http"}://127.0.0.1:${port}`;
  const cookie = authenticate ? await bootstrapAdmin(url) : undefined;
  return { root, server, port, url, cookie, distDir,
    json: (url, options = {}) => json(url, {
      ...options, headers: { Cookie: cookie, ...options.headers },
    }),
  };
}

async function bootstrapAdmin(url) {
  const login = await json(`${url}/api/auth/admin-login`, {
    method: "POST", body: { username: "admin", password: "admin" },
  });
  assert.equal(login.response.status, 200);
  return sessionCookie(login);
}

function sessionCookie({ response }) {
  const cookie = response.headers.get("set-cookie");
  assert.match(cookie, /HttpOnly; SameSite=Strict/);
  return cookie.split(";")[0];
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

test("startup creates each missing setup file and preserves the others", (t) => {
  const root = mkdtempSync(join(tmpdir(), "mermaid-bootstrap-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const dataDir = join(root, "new", "data");
  const setupFiles = ["admin.json", "users.json", "session-config.json"];
  const read = (name) => readFileSync(join(dataDir, name), "utf8");
  const verifyDefault = {
    "admin.json": (admin) => {
      assert.equal(admin.username, "admin");
      assert.match(admin.passwordHash, /^scrypt:[0-9a-f]{32}:[0-9a-f]{128}$/);
      assert.equal(admin.totpSecret, null);
      assert.equal(admin.lastUsedTimeStep, null);
    },
    "users.json": (users) => assert.deepEqual(users, { users: [] }),
    "session-config.json": (config) =>
      assert.deepEqual(config, { sessionHours: 12, graceMinutes: 30 }),
  };
  const assertInitialized = (name) => {
    verifyDefault[name](JSON.parse(read(name)));
    assert.equal(statSync(join(dataDir, name)).mode & 0o777, 0o600);
  };

  createWorkspaceServer({ dataDir });
  for (const name of setupFiles) assertInitialized(name);
  for (const folder of ["drafts", "saved"])
    assert.equal(statSync(join(dataDir, folder)).isDirectory(), true);

  writeFileSync(join(dataDir, "session-config.json"), '{"sessionHours":4,"graceMinutes":15}');
  writeFileSync(join(dataDir, "users.json"), JSON.stringify({
    users: [{
      username: "existing-user",
      totpSecret: "GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ",
      lastUsedTimeStep: null,
    }],
  }));

  for (const missing of setupFiles) {
    const existing = setupFiles.filter((name) => name !== missing);
    const before = existing.map(read);
    rmSync(join(dataDir, missing));
    createWorkspaceServer({ dataDir });
    assertInitialized(missing);
    assert.deepEqual(existing.map(read), before);
  }
});

test("workspace API returns bounded filtered pages and rejects invalid page values", async (t) => {
  const { root, url, json } = await fixture(t);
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

function rawRequest(port, path, headers = {}, { ca, body: requestBody } = {}) {
  return new Promise((resolve, reject) => {
    const send = ca ? secureRequest : request;
    const req = send(
      { hostname: "127.0.0.1", port, path, headers, ca, method: requestBody === undefined ? "GET" : "POST" },
      (response) => {
        let body = "";
        response.setEncoding("utf8");
        response.on("data", (chunk) => {
          body += chunk;
        });
        const fingerprint = response.socket.getPeerCertificate?.().fingerprint256;
        response.on("end", () => resolve({
          status: response.statusCode, headers: response.headers, body: JSON.parse(body), fingerprint,
        }));
      },
    );
    req.on("error", reject);
    req.end(requestBody);
  });
}

test("HTTP API creates, edits, saves, and opens actual files", async (t) => {
  const { url, json } = await fixture(t);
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

test("audit files are created only by events and switch dates at Singapore midnight", (t) => {
  const dataDir = mkdtempSync(join(tmpdir(), "mermaid-daily-audit-"));
  t.after(() => rmSync(dataDir, { recursive: true, force: true }));
  let time = Date.parse("2026-11-25T15:59:59Z");
  const audit = createAuditStore(dataDir, () => time);

  assert.deepEqual(audit.page().entries, []);
  assert.deepEqual(readdirSync(dataDir), []);
  const admin = { username: "admin", role: "admin" };
  audit.record(admin, "login");
  assert.deepEqual(readdirSync(dataDir), ["audit-2026-11-25.json"]);
  time += 1000;
  audit.record(admin, "logout");
  assert.deepEqual(readdirSync(dataDir).sort(), ["audit-2026-11-25.json", "audit-2026-11-26.json"]);
  assert.equal(JSON.parse(readFileSync(join(dataDir, "audit-2026-11-26.json"), "utf8"))[0].timestamp,
    "2026-11-25T16:00:00.000Z");

  const latest = audit.page();
  assert.equal(latest.date, "2026-11-26");
  assert.deepEqual(latest.dates, ["2026-11-26", "2026-11-25"]);
  assert.deepEqual(latest.entries.map(({ action, localTime }) => [action, localTime]),
    [["logout", "2026-11-26 00:00:00"]]);
  assert.equal(audit.page({ date: "2026-11-25" }).entries[0].action, "login");
  assert.deepEqual(audit.page({ date: "2026-11-24" }).entries, []);
  assert.deepEqual(readdirSync(dataDir).sort(), ["audit-2026-11-25.json", "audit-2026-11-26.json"]);
});

test("older JSON audit entries appear on their Singapore dates without changing stored history", (t) => {
  const dataDir = mkdtempSync(join(tmpdir(), "mermaid-older-audit-"));
  t.after(() => rmSync(dataDir, { recursive: true, force: true }));
  const entries = [
    { timestamp: "2026-11-24T14:00:00.000Z", username: "alice", role: "user", action: "login" },
    { timestamp: "2026-11-24T16:05:00.000Z", username: "alice", role: "user", action: "file_created", fileName: "Original.mmd" },
    { timestamp: "2026-11-25T08:00:00.000Z", username: "admin", role: "admin", action: "session_settings_updated" },
  ];
  const auditPath = join(dataDir, "audit.json");
  writeFileSync(auditPath, JSON.stringify(entries));
  const audit = createAuditStore(dataDir, () => Date.parse("2026-11-25T09:00:00Z"));
  audit.record({ username: "admin", role: "admin" }, "login");
  assert.deepEqual(audit.page({ date: "2026-11-25" }).entries.map(({ description }) => description), [
    "Admin signed in", "Admin updated session settings", 'alice created file "Original.mmd"',
  ]);
  assert.deepEqual(audit.page({ date: "2026-11-24" }).entries.map(({ description }) => description),
    ["alice signed in"]);
  assert.deepEqual(JSON.parse(readFileSync(auditPath, "utf8")), entries);
});

test("a signed-in regular user can delete a shared draft while its saved source stays protected", async (t) => {
  const timestamp = 1700000000000;
  const { root, url, json: adminJson } = await fixture(t, { now: () => timestamp });
  const dataDir = join(root, "data");
  const code = "flowchart LR\n A --> B";
  writeFileSync(join(dataDir, "saved", "Original.mmd"), code);
  const opened = await adminJson(`${url}/api/saved/Original.mmd/open`, {
    method: "POST", body: {},
  });
  assert.equal(opened.response.status, 200);
  const { id } = opened.body;
  const draftUrl = `${url}/api/drafts/${id}`;
  const savedUrl = `${url}/api/saved/Original.mmd`;
  const created = await adminJson(`${url}/api/admin/users`, {
    method: "POST", body: { username: "alice" },
  });
  assert.equal(created.response.status, 201);
  const otp = new TOTP({ secret: created.body.secret }).generate({ timestamp });
  const login = await json(`${url}/api/auth/login`, {
    method: "POST", body: { username: "alice", otp },
  });
  assert.equal(login.response.status, 200);
  const removal = { method: "DELETE", headers: { Cookie: sessionCookie(login) } };

  assert.equal((await json(draftUrl, { method: "DELETE" })).response.status, 401);
  assert.equal((await adminJson(draftUrl)).response.status, 200);
  assert.equal((await json(`${url}/api/drafts/Original.mmd`, removal)).body.code, "INVALID_ID");
  assert.equal((await json(savedUrl, removal)).response.status, 403);
  assert.equal((await json(draftUrl, removal)).response.status, 200);
  assert.equal((await adminJson(draftUrl)).response.status, 404);
  assert.equal((await json(draftUrl, removal)).response.status, 404);
  assert.deepEqual(readdirSync(join(dataDir, "drafts")), []);
  assert.equal((await adminJson(savedUrl)).body.code, code);

  const audit = JSON.parse(readFileSync(join(dataDir, "audit-2023-11-15.json"), "utf8"));
  assert.deepEqual(audit.filter(({ action }) => action === "draft_deleted"), [{
    timestamp: new Date(timestamp).toISOString(),
    username: "alice",
    role: "user",
    action: "draft_deleted",
    draftId: id,
    fileName: "Original.mmd",
    description: 'alice deleted draft for "Original.mmd"',
  }]);
});

test("group permissions grant and revoke specific operations for an already signed-in user", async (t) => {
  const timestamp = 1700000000000;
  const { root, url, json: adminJson } = await fixture(t, { now: () => timestamp });
  const admin = (path, method, body) => adminJson(url + path, { method, body });
  const created = await admin("/api/admin/users", "POST", { username: "alice" });
  const otp = new TOTP({ secret: created.body.secret }).generate({ timestamp });
  const login = await json(`${url}/api/auth/login`, {
    method: "POST", body: { username: "alice", otp },
  });
  const headers = { Cookie: sessionCookie(login) };
  const user = (path, method, body) => json(url + path, { method, headers, body });
  const audit = () => fetch(`${url}/admin/audit`, { headers });
  const userPath = "/api/admin/users";
  const groupsPath = "/api/admin/groups";
  const draft = await admin("/api/drafts", "POST", { code: "graph LR\n A --> B" });
  const draftPath = `/api/drafts/${draft.body.id}`;
  const saved = await admin(`${draftPath}/save`, "POST", { name: "Diagram" });
  assert.equal(saved.response.status, 200);
  const savedPath = "/api/saved/Diagram.mmd";
  const { body: defaults } = await admin(groupsPath);
  assert.deepEqual(defaults.groups, [{
    id: "default", name: "Default access", permissions: ["deleteDraft"], members: ["alice"],
  }]);
  assert.deepEqual((await user("/api/auth/session")).body.permissions, ["deleteDraft"]);
  assert.equal((await user(groupsPath)).response.status, 403);
  assert.equal((await user(groupsPath, "POST", { name: "Self grant", permissions: ["deleteSaved"], members: ["alice"] })).response.status, 403);
  assert.equal((await user(savedPath, "DELETE")).response.status, 403);
  assert.equal((await audit()).status, 403);
  assert.equal((await user(userPath, "POST", { username: "bob" })).response.status, 403);

  const group = await admin(groupsPath, "POST", {
    name: "Operators", permissions: ["viewAudit", "addUser"], members: ["alice"],
  });
  assert.equal(group.response.status, 201);
  const groupPath = `${groupsPath}/${group.body.id}`;
  assert.equal((await audit()).status, 200);
  assert.equal((await admin(`${groupsPath}/default`, "PUT", {
    permissions: ["deleteDraft", "deleteSaved"], members: [],
  })).response.status, 200);
  const bob = await user(userPath, "POST", { username: "bob" });
  assert.equal(bob.response.status, 201);
  const bobLogin = await json(`${url}/api/auth/login`, {
    method: "POST",
    body: { username: "bob", otp: new TOTP({ secret: bob.body.secret }).generate({ timestamp }) },
  });
  const bobHeaders = { Cookie: sessionCookie(bobLogin) };
  assert.deepEqual((await json(`${url}/api/auth/session`, { headers: bobHeaders })).body.permissions, []);
  assert.equal((await user(`${userPath}/bob/enrollment`)).response.status, 403);
  assert.equal((await user(`${userPath}/bob`, "DELETE")).response.status, 403);
  assert.equal((await user("/api/admin/session-config")).response.status, 403);
  assert.equal((await user(savedPath, "DELETE")).response.status, 403);

  const reloaded = await fixture(t, {
    now: () => timestamp,
    initialUsers: readFileSync(join(root, "data", "users.json"), "utf8"),
  });
  const reloadedGroups = await reloaded.json(reloaded.url + groupsPath);
  assert.deepEqual(reloadedGroups.body.groups.find(({ id }) => id === group.body.id), group.body);

  assert.equal((await admin(groupPath, "PUT", {
    ...group.body, permissions: ["deleteSaved", "deleteUser"],
  })).response.status, 200);
  assert.equal((await admin(`${groupsPath}/default`, "PUT", {
    permissions: ["deleteDraft"], members: ["bob"],
  })).response.status, 200);
  assert.equal((await audit()).status, 403);
  assert.equal((await user(userPath, "POST", { username: "carol" })).response.status, 403);
  const opened = await user(`${savedPath}/open`, "POST", {});
  assert.equal((await user(`/api/drafts/${opened.body.id}`, "DELETE")).response.status, 403);
  assert.equal((await user(`${userPath}/admin`, "DELETE")).response.status, 404);
  assert.equal((await user(`${userPath}/bob`, "DELETE")).response.status, 200);
  assert.equal((await user(savedPath, "DELETE")).response.status, 200);
  assert.equal((await user(savedPath)).response.status, 404);
  assert.equal((await user(`/api/drafts/${opened.body.id}`)).body.code, draft.body.code);
  assert.equal((await admin(groupPath, "DELETE")).response.status, 200);
  assert.deepEqual((await user("/api/auth/session")).body.permissions, []);
  assert.equal((await user(`${userPath}/alice`, "DELETE")).response.status, 403);
});

test("audit records successful admin, session, and file activity without private payloads", async (t) => {
  const timestamp = 1700000000000;
  const now = () => timestamp;
  const { root, url, server, distDir, cookie, json: adminJson } = await fixture(t, { now });
  const dataDir = join(root, "data");
  const auditPath = join(dataDir, "audit-2023-11-15.json");
  const readAudit = () => readFileSync(auditPath, "utf8");
  const created = await adminJson(`${url}/api/admin/users`, {
    method: "POST", body: { username: "Alice" },
  });
  assert.equal(created.response.status, 201);
  const otp = new TOTP({ secret: created.body.secret }).generate({ timestamp });
  const login = (otp) => json(`${url}/api/auth/login`, {
    method: "POST", body: { username: "ALICE", otp },
  });
  assert.equal((await login("failed-token")).response.status, 401);
  const userCookie = sessionCookie(await login(otp));
  const headers = { Cookie: userCookie };
  const user = (path, method, body) => json(url + path, { method, headers, body });

  const draft = (await user("/api/drafts", "POST", { code: "private-original" })).body;
  const draftPath = `/api/drafts/${draft.id}`;
  const changes = { code: "private-change", title: "private-title" };
  assert.equal((await user(draftPath, "PUT", changes)).response.status, 200);
  assert.equal((await user(draftPath, "PUT", changes)).response.status, 200);
  assert.equal((await user(`${draftPath}/save`, "POST", { name: "../invalid" })).response.status, 400);
  assert.equal((await user(`${draftPath}/save`, "POST", { name: "A & B" })).response.status, 200);
  const open = () => user("/api/saved/A%20%26%20B.mmd/open", "POST", {});
  const reopened = (await open()).body;
  assert.equal((await open()).body.id, reopened.id);
  const reopenPath = `/api/drafts/${reopened.id}`;
  assert.equal((await user(reopenPath, "PUT", { ...changes, code: "private-overwrite" })).response.status, 200);
  assert.equal((await user(`${reopenPath}/save`, "POST", {})).response.status, 200);
  const unchanged = (await open()).body;
  assert.equal((await user(`/api/drafts/${unchanged.id}/save`, "POST", {})).response.status, 200);

  const auditUrl = `${url}/admin/audit`;
  assert.equal((await fetch(auditUrl, { redirect: "manual" })).headers.get("location"), "/admin/login");
  assert.equal((await fetch(auditUrl, { headers })).status, 403);
  const adminPage = await fetch(`${url}/admin`, { headers: { Cookie: cookie } });
  const auditLink = (await adminPage.text()).match(/<a\b[^>]*href="\/admin\/audit"[^>]*>(.*?)<\/a>/s);
  assert.ok(auditLink, "The Admin Console links to Audit logs");
  assert.match(auditLink[1], /<svg\b[^>]*aria-hidden="true"[^>]*>.*?<\/svg><span>Audit logs<\/span>/s);
  const screen = await fetch(auditUrl, { headers: { Cookie: cookie } });
  assert.equal(screen.status, 200);
  assert.equal(screen.headers.get("cache-control"), "no-store");
  const html = await screen.text();
  assert.match(html, /<h1>Audit logs<\/h1>/);
  assert.match(html, /alice created file &quot;A &amp; B\.mmd&quot;/);
  assert.match(html, /alice updated file &quot;A &amp; B\.mmd&quot;/);
  assert.ok(html.indexOf("alice updated file") < html.indexOf("alice created file"));
  assert.equal((await fetch(`${auditUrl}?offset=-1`, { headers: { Cookie: cookie } })).status, 400);

  assert.equal((await user("/api/auth/logout", "POST", {})).response.status, 200);
  assert.equal((await user("/api/auth/logout", "POST", {})).response.status, 200);
  assert.equal((await adminJson(`${url}/api/admin/users/ALICE`, { method: "DELETE" })).response.status, 200);
  assert.equal((await adminJson(`${url}/api/auth/logout`, { method: "POST", body: {} })).response.status, 200);

  const entry = (username, role, action, details = {}) => ({
    timestamp: new Date(timestamp).toISOString(), username, role, action, ...details,
  });
  const admin = (action, details) => entry("admin", "admin", action, details);
  const alice = (action, details) => entry("alice", "user", action, details);
  const events = [
    admin("login"),
    admin("user_created", { targetUsername: "alice" }),
    alice("login"),
    alice("draft_created", { draftId: draft.id }),
    alice("draft_updated", { draftId: draft.id }),
    alice("file_created", { draftId: draft.id, fileName: "A & B.mmd" }),
    alice("draft_created", { draftId: reopened.id, fileName: "A & B.mmd" }),
    alice("draft_updated", { draftId: reopened.id, fileName: "A & B.mmd" }),
    alice("file_updated", { draftId: reopened.id, fileName: "A & B.mmd" }),
    alice("draft_created", { draftId: unchanged.id, fileName: "A & B.mmd" }),
    alice("logout"),
    admin("user_removed", { targetUsername: "alice" }),
    admin("logout"),
  ];
  const raw = readAudit();
  const audit = JSON.parse(raw);
  assert.deepEqual(audit.map(({ description, ...entry }) => entry), events);
  for (const [action, description] of [
    ["user_created", 'Admin created user "alice"'],
    ["user_removed", 'Admin deleted user "alice"'],
    ["file_created", 'alice created file "A & B.mmd"'],
    ["file_updated", 'alice updated file "A & B.mmd"'],
  ]) assert.equal(audit.find((entry) => entry.action === action).description, description);
  if (process.platform !== "win32") assert.equal(statSync(auditPath).mode & 0o777, 0o600);
  for (const privateValue of [
    created.body.secret, JSON.stringify(otp), cookie.split("=")[1], userCookie.split("=")[1],
    "private-original", "private-change", "private-title", "private-overwrite", "failed-token", root,
  ]) assert.equal(raw.includes(privateValue), false);

  await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  const restarted = createWorkspaceServer({ dataDir, distDir, now });
  restarted.listen(0, "127.0.0.1");
  await once(restarted, "listening");
  t.after(() => new Promise((resolve) => restarted.close(resolve)));
  const newUrl = `http://127.0.0.1:${restarted.address().port}`;
  const newCookie = await bootstrapAdmin(newUrl);
  assert.deepEqual(JSON.parse(readAudit()).map(({ description, ...entry }) => entry), [...events, admin("login")]);
  const history = await fetch(`${newUrl}/admin/audit`, { headers: { Cookie: newCookie } });
  assert.match(await history.text(), /A &amp; B\.mmd/);
});

test("audit screen paginates the selected Singapore date newest first", async (t) => {
  const { root, url, cookie } = await fixture(t, { now: () => Date.parse("2023-11-16T10:00:00Z") });
  const events = Array.from({ length: 51 }, (_, index) => ({
    timestamp: new Date(1700000000000 + index).toISOString(),
    username: `user-${index}`, role: "user", action: "login",
  }));
  writeFileSync(join(root, "data", "audit-2023-11-15.json"), JSON.stringify(events));
  const auditUrl = `${url}/admin/audit`;
  const page = async (suffix) => (await fetch(auditUrl + suffix, { headers: { Cookie: cookie } })).text();
  const defaultPage = await page("");
  assert.match(defaultPage, /value="2023-11-16" selected/);
  assert.doesNotMatch(defaultPage, /user-50<\/td>/);
  const latest = await page("?date=2023-11-15");
  assert.match(latest, /Time \(SGT\)/);
  assert.match(latest, /2023-11-15 06:13:20/);
  assert.match(latest, /value="2023-11-15" selected/);
  assert.equal(latest.match(/<tbody>([\s\S]+)<\/tbody>/)[1].match(/<tr>/g).length, 50);
  assert.ok(latest.indexOf("user-50</td>") < latest.indexOf("user-1</td>"));
  assert.doesNotMatch(latest, /user-0<\/td>/);
  assert.match(latest, /date=2023-11-15&amp;offset=50">Older entries/);
  const oldest = await page("?date=2023-11-15&offset=50");
  assert.match(oldest, /user-0<\/td>/);
  assert.doesNotMatch(oldest, /user-1<\/td>/);
  assert.match(oldest, /date=2023-11-15&amp;offset=0">Newer entries/);
  for (const invalid of ["2023-11-31", "../admin.json", "2023-11-1"]) {
    assert.equal((await fetch(auditUrl + "?date=" + encodeURIComponent(invalid), {
      headers: { Cookie: cookie },
    })).status, 400);
  }
});

test("an unavailable audit file preserves successful operations and existing audit data", async (t) => {
  const { root, url, cookie, json: adminJson } = await fixture(t, { now: () => 1700000000000 });
  const auditPath = join(root, "data", "audit-2023-11-15.json");
  const previousPath = join(root, "data", "audit-2023-11-14.json");
  writeFileSync(previousPath, JSON.stringify([
    { timestamp: "2023-11-14T12:00:00.000Z", username: "older-user", role: "user", action: "login" },
  ]));
  writeFileSync(auditPath, "malformed existing log\n");
  const created = await adminJson(`${url}/api/drafts`, {
    method: "POST", body: { code: "saved despite audit failure" },
  });
  assert.equal(created.response.status, 201);
  assert.equal((await adminJson(`${url}/api/drafts/${created.body.id}`)).response.status, 200);
  const screen = (suffix = "") => fetch(`${url}/admin/audit${suffix}`, { headers: { Cookie: cookie } });
  assert.match(await (await screen()).text(), /Could not read the audit file for 2023-11-15/);
  assert.match(await (await screen("?date=2023-11-14")).text(), /older-user signed in/);
  assert.equal(readFileSync(auditPath, "utf8"), "malformed existing log\n");
});

test("server serves only the app and never exposes data or source files", async (t) => {
  const { url, json, cookie } = await fixture(t);
  await json(`${url}/api/drafts`, {
    method: "POST",
    body: { code: "private diagram" },
  });
  const response = await fetch(url, { headers: { Cookie: cookie } });
  assert.equal(response.status, 200);
  assert.match(await response.text(), /Local workspace/);
  assert.match(response.headers.get("content-type"), /text\/html/);
  for (const path of [
    "/data/saved/private.mmd",
    "/data/drafts",
    "/data/admin.json",
    "/data/users.json",
    "/data/session-config.json",
    "/data/audit.json",
    "/data/audit-2023-11-15.json",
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
  const { url, port, json } = await fixture(t);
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

test("network access accepts the connected IPv4 address and still validates Host and Origin", async (t) => {
  const networkAddress = Object.values(networkInterfaces()).flat().find(
    ({ family, internal }) => family === "IPv4" && !internal,
  )?.address;
  if (!networkAddress) return t.skip("No non-loopback IPv4 interface available");

  const { port } = await fixture(t, { authenticate: false, networkAccess: true });
  const url = `http://${networkAddress}:${port}`;
  assert.equal((await fetch(`${url}/login`)).status, 200);
  assert.equal((await fetch(`http://localhost:${port}/login`)).status, 200);

  const wrongInterface = await rawRequest(port, "/login", {
    Host: `${networkAddress}:${port}`,
  });
  assert.equal(wrongInterface.status, 400);
  assert.equal(wrongInterface.body.code, "INVALID_HOST");

  const login = (origin) => json(`${url}/api/auth/admin-login`, {
    method: "POST",
    headers: { Origin: origin },
    body: { username: "admin", password: "admin" },
  });
  const wrongOrigin = await login(`http://127.0.0.1:${port}`);
  assert.equal(wrongOrigin.response.status, 400);
  assert.equal(wrongOrigin.body.code, "INVALID_ORIGIN");
  assert.equal((await login(url)).response.status, 200);
});

test("HTTPS renews IP certificates under the same authority and secures sign-in", async (t) => {
  const directory = mkdtempSync(join(tmpdir(), "mermaid-test-tls-"));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const openssl = spawnSync("openssl", ["version"], { stdio: "ignore" });
  if (openssl.error?.code === "ENOENT") return t.skip("OpenSSL is required to generate certificates");
  const first = createLocalCertificateAuthority(directory);
  const previous = first.issue(["192.0.2.10"]);
  const reloaded = createLocalCertificateAuthority(directory);
  assert.deepEqual(reloaded.certificate, first.certificate);

  const tls = reloaded.issue(["192.0.2.20"]);
  const root = new X509Certificate(first.certificate);
  const current = new X509Certificate(tls.cert);
  assert.equal(new X509Certificate(previous.cert).checkIP("192.0.2.10"), "192.0.2.10");
  assert.equal(current.checkIP("192.0.2.20"), "192.0.2.20");
  assert.equal(current.checkIP("192.0.2.10"), undefined);
  assert.ok(current.verify(root.publicKey));

  const { port, server, url } = await fixture(t, { authenticate: false, tls: previous });
  server.setSecureContext(tls);
  const post = (path, origin, body, headers = {}) => rawRequest(port, path, {
    Origin: origin,
    "Content-Type": "application/json",
    ...headers,
  }, { ca: first.certificate, body: JSON.stringify(body) });
  const credentials = { username: "admin", password: "admin" };
  const wrongOrigin = await post("/api/auth/admin-login", `http://127.0.0.1:${port}`, credentials);
  assert.equal(wrongOrigin.status, 400);
  assert.equal(wrongOrigin.body.code, "INVALID_ORIGIN");

  const login = await post("/api/auth/admin-login", url, credentials);
  assert.equal(login.status, 200);
  assert.equal(login.fingerprint, current.fingerprint256);
  const [cookie] = login.headers["set-cookie"];
  assert.match(cookie, /; Secure\b/);
  const logout = await post("/api/auth/logout", url, {}, { Cookie: cookie.split(";")[0] });
  assert.equal(logout.status, 200);
  assert.match(logout.headers["set-cookie"][0], /; Secure; Max-Age=0$/);
});

test("JSON body boundaries return safe validation errors", async (t) => {
  const { url, json, cookie } = await fixture(t);
  for (const [body, contentType] of [
    ["{broken", "application/json"],
    ["null", "application/json"],
    ["[]", "application/json"],
    ["{}", "text/plain"],
  ]) {
    const response = await fetch(`${url}/api/drafts`, {
      method: "POST",
      body,
      headers: { "Content-Type": contentType, Cookie: cookie },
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
  const { url, json } = await fixture(t);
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
  const { url, root, json } = await fixture(t);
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

test("a created user can sign in once per code and cannot access admin routes", async (t) => {
  const timestamp = 1700000000000;
  const { root, url, json: adminJson } = await fixture(t, { now: () => timestamp });
  const unauthenticated = await fetch(url, { redirect: "manual" });
  assert.equal(unauthenticated.headers.get("location"), "/login");
  assert.equal((await json(`${url}/api/workspace`)).response.status, 401);
  const create = (username) => adminJson(`${url}/api/admin/users`, {
    method: "POST", body: { username },
  });
  const alice = await create("Alice");
  assert.equal(alice.response.status, 201);
  assert.match(alice.body.qr, /^data:image\/png;base64,/);
  assert.match(alice.body.secret, /^[A-Z2-7]{32}$/);
  assert.notEqual((await create("Bob")).body.secret, alice.body.secret);
  assert.equal((await create("alice")).response.status, 409);
  assert.equal((await create("ADMIN")).response.status, 409);
  const list = await adminJson(`${url}/api/admin/users`);
  assert.deepEqual(list.body, { users: ["alice", "bob"] });
  const otp = new TOTP({ secret: alice.body.secret }).generate({ timestamp });
  const login = () => json(`${url}/api/auth/login`, {
    method: "POST", body: { username: "ALICE", otp },
  });
  const user = await login();
  assert.deepEqual(user.body, { username: "alice", role: "user" });
  const headers = { Cookie: sessionCookie(user) };
  assert.equal((await json(`${url}/api/workspace`, { headers })).response.status, 200);
  assert.equal((await json(`${url}/api/admin/users`, { headers })).response.status, 403);
  const setupUrl = `${url}/api/admin/users/alice/enrollment`;
  assert.equal((await json(setupUrl, { headers })).response.status, 403);
  assert.equal((await json(setupUrl)).response.status, 401);
  assert.equal((await fetch(`${url}/admin`, { headers })).status, 403);
  assert.equal((await login()).response.status, 401);
  const persisted = JSON.parse(readFileSync(join(root, "data", "users.json")));
  assert.equal(persisted.users[0].lastUsedTimeStep, Math.floor(timestamp / 30000));
  assert.equal((await json(`${url}/api/auth/logout`, {
    method: "POST", headers, body: {},
  })).response.status, 200);
  assert.equal((await json(`${url}/api/workspace`, { headers })).response.status, 401);
});

test("a successful login replaces the old session for the same account", async (t) => {
  let timestamp = 1700000000000;
  const { root, url, json: adminJson } = await fixture(t, { now: () => timestamp });
  const usersPath = join(root, "data", "users.json");
  const savedSession = () => JSON.parse(readFileSync(usersPath, "utf8")).users[0].session;
  const created = await adminJson(`${url}/api/admin/users`, {
    method: "POST", body: { username: "alice" },
  });
  assert.equal(created.response.status, 201);
  const totp = new TOTP({ secret: created.body.secret });
  const login = (username) => json(`${url}/api/auth/login`, {
    method: "POST", body: { username, otp: totp.generate({ timestamp }) },
  });
  const first = { Cookie: sessionCookie(await login("alice")) };
  assert.deepEqual(savedSession(), {
    tokenHash: createHash("sha256").update(first.Cookie.split("=")[1]).digest("hex"),
    expiresAt: timestamp + 12 * 60 * 60 * 1000,
    renewUntil: timestamp + (12 * 60 + 30) * 60 * 1000,
  });
  const session = (headers) => json(`${url}/api/auth/session`, { headers });
  assert.equal((await login("alice")).response.status, 401);
  assert.equal((await session(first)).response.status, 200);

  timestamp += 30000;
  const second = { Cookie: sessionCookie(await login("ALICE")) };
  assert.deepEqual(savedSession(), {
    tokenHash: createHash("sha256").update(second.Cookie.split("=")[1]).digest("hex"),
    expiresAt: timestamp + 12 * 60 * 60 * 1000,
    renewUntil: timestamp + (12 * 60 + 30) * 60 * 1000,
  });
  assert.equal((await session(first)).response.status, 401);
  assert.equal((await json(`${url}/api/auth/session/renew`, {
    method: "POST", body: {}, headers: first,
  })).response.status, 401);
  assert.equal((await json(`${url}/api/workspace`, { headers: first })).response.status, 401);
  assert.equal((await fetch(url, { headers: first, redirect: "manual" })).headers.get("location"), "/login");
  assert.equal((await session(second)).response.status, 200);
  assert.equal((await adminJson(`${url}/api/auth/session`)).body.role, "admin");

  await json(`${url}/api/auth/logout`, { method: "POST", body: {}, headers: first });
  assert.equal((await session(second)).response.status, 200);
  await json(`${url}/api/auth/logout`, { method: "POST", body: {}, headers: second });
  assert.equal(savedSession(), null);
});

test("only admin can remove a user and revoke their account and session", async (t) => {
  let timestamp = 1700000000000;
  const { root, url, json: adminJson } = await fixture(t, { now: () => timestamp });
  const users = `${url}/api/admin/users`;
  const add = (username) => adminJson(users, { method: "POST", body: { username } });
  const alice = await add("alice");
  assert.equal(alice.response.status, 201);
  assert.equal((await add("bob")).response.status, 201);
  const totp = new TOTP({ secret: alice.body.secret });
  const login = () => json(`${url}/api/auth/login`, {
    method: "POST", body: { username: "alice", otp: totp.generate({ timestamp }) },
  });
  const headers = { Cookie: sessionCookie(await login()) };
  const removal = { method: "DELETE" };
  assert.equal((await json(`${users}/alice`, removal)).response.status, 401);
  assert.equal((await json(`${users}/alice`, { ...removal, headers })).response.status, 403);
  assert.equal((await adminJson(`${users}/admin`, removal)).response.status, 404);
  const removed = await adminJson(`${users}/ALICE`, removal);
  assert.equal(removed.response.status, 200);
  assert.deepEqual(removed.body, { users: ["bob"] });
  assert.equal((await json(`${url}/api/workspace`, { headers })).response.status, 401);
  assert.equal((await json(`${url}/api/auth/session/renew`, {
    method: "POST", body: {}, headers,
  })).response.status, 401);
  assert.equal((await adminJson(`${users}/alice/enrollment`)).response.status, 404);
  timestamp += 30000;
  assert.equal((await login()).response.status, 401);
  const stored = JSON.parse(readFileSync(join(root, "data", "users.json"), "utf8"));
  assert.deepEqual(stored.users.map(({ username }) => username), ["bob"]);
  assert.equal((await add("alice")).response.status, 201);
});

test("the admin cookie must match the session in admin.json", async (t) => {
  const { root, url, cookie, json: adminJson } = await fixture(t);
  const path = join(root, "data", "admin.json");
  const config = JSON.parse(readFileSync(path, "utf8"));
  assert.equal(config.session?.tokenHash,
    createHash("sha256").update(cookie.split("=")[1]).digest("hex"));
  assert.equal((await adminJson(`${url}/api/auth/session`)).response.status, 200);

  config.session.tokenHash = "0".repeat(64);
  writeFileSync(path, JSON.stringify(config));
  assert.equal((await adminJson(`${url}/api/auth/session`)).response.status, 401);
});

test("configured expiry pauses access and allows explicit renewal only during the 30-minute grace period", async (t) => {
  const start = 1700000000000;
  let timestamp = start;
  const { root, url, cookie, json: adminJson } = await fixture(t, {
    now: () => timestamp, sessionHours: 1,
  });
  const hour = 60 * 60 * 1000;
  const grace = 30 * 60 * 1000;
  const savedExpiry = () =>
    JSON.parse(readFileSync(join(root, "data", "admin.json"), "utf8")).session.expiresAt;
  const renew = () => adminJson(`${url}/api/auth/session/renew`, { method: "POST", body: {} });
  const session = () => adminJson(`${url}/api/auth/session`);
  const configPath = `${url}/api/admin/session-config`;
  assert.deepEqual((await adminJson(configPath)).body, { sessionHours: 1, graceMinutes: 30 });
  assert.equal((await json(configPath)).response.status, 401);
  assert.equal((await adminJson(configPath, {
    method: "PUT", body: { sessionHours: 1, graceMinutes: -1 },
  })).response.status, 400);
  assert.deepEqual((await adminJson(configPath, {
    method: "PUT", body: { sessionHours: 2, graceMinutes: 10 },
  })).body, { sessionHours: 2, graceMinutes: 10 });
  assert.deepEqual(JSON.parse(readFileSync(join(root, "data", "session-config.json"), "utf8")),
    { sessionHours: 2, graceMinutes: 10 });
  const audit = JSON.parse(readFileSync(join(root, "data", "audit-2023-11-15.json"), "utf8"));
  assert.deepEqual(audit.map(({ action }) => action), ["login", "session_settings_updated"]);
  const { previousSettings, newSettings, description } = audit.at(-1);
  assert.deepEqual(previousSettings, { sessionHours: 1, graceMinutes: 30 });
  assert.deepEqual(newSettings, { sessionHours: 2, graceMinutes: 10 });
  const change = "Admin updated session settings from 1 h session, 30 min grace to 2 h session, 10 min grace";
  assert.equal(description, change);
  const screen = await fetch(`${url}/admin/audit`, { headers: { Cookie: cookie } });
  assert.ok((await screen.text()).includes(change));
  assert.equal(savedExpiry(), start + hour);
  timestamp += hour - 1;
  assert.equal((await session()).response.status, 200);
  assert.equal((await renew()).response.status, 409);
  timestamp++;
  assert.equal((await session()).response.status, 401);
  timestamp += grace - 1;
  assert.equal((await renew()).response.status, 200);
  assert.equal(savedExpiry(), timestamp + 2 * hour);
  assert.equal((await session()).response.status, 200);
  timestamp += 2 * hour + 10 * 60 * 1000;
  assert.equal((await renew()).response.status, 401);
  assert.equal((await session()).response.status, 401);
});

test("admin OTP activation persists across restart and disables password-only sign-in", async (t) => {
  let timestamp = 1700000000000;
  const now = () => timestamp;
  const { root, url, server, distDir, json: adminJson } = await fixture(t, { now });
  const dataDir = join(root, "data");
  const path = join(dataDir, "admin.json");
  const readAdmin = () => JSON.parse(readFileSync(path));
  assert.equal(readAdmin().totpSecret, null);
  assert.equal(statSync(path).mode & 0o777, 0o600);
  assert.equal(statSync(join(dataDir, "users.json")).mode & 0o777, 0o600);
  const setupUrl = `${url}/api/admin/totp`;
  const setup = await adminJson(setupUrl, { method: "POST", body: {} });
  assert.equal(setup.response.status, 201);
  assert.equal(readAdmin().totpSecret, null);
  const oldCode = new TOTP({ secret: setup.body.secret }).generate({ timestamp });
  const headers = { Cookie: await bootstrapAdmin(url) };
  const superseded = await adminJson(`${setupUrl}/confirm`, {
    method: "POST", body: { otp: oldCode },
  });
  assert.equal(superseded.body.code, "SIGN_IN_REQUIRED");
  const otherConfirm = await json(`${setupUrl}/confirm`, {
    method: "POST",
    headers,
    body: { otp: oldCode },
  });
  assert.equal(otherConfirm.body.code, "SETUP_EXPIRED");
  const replacement = await json(setupUrl, { method: "POST", body: {}, headers });
  assert.equal(replacement.response.status, 201);
  const totp = new TOTP({ secret: replacement.body.secret });
  const confirm = (otp) => json(`${setupUrl}/confirm`, {
    method: "POST", headers, body: { otp },
  });
  assert.equal((await confirm("wrong")).response.status, 401);
  assert.equal((await confirm(totp.generate({ timestamp }))).response.status, 200);
  assert.equal(readAdmin().totpSecret, replacement.body.secret);
  const audit = JSON.parse(readFileSync(join(dataDir, "audit-2023-11-15.json"), "utf8"));
  assert.deepEqual(audit.at(-1), {
    timestamp: new Date(timestamp).toISOString(), username: "admin", role: "admin",
    action: "admin_authenticator_enabled", description: "Admin enabled their authenticator",
  });

  await new Promise((resolve, reject) =>
    server.close((error) => error ? reject(error) : resolve()));
  const restarted = createWorkspaceServer({ dataDir, distDir, now });
  restarted.listen(0, "127.0.0.1");
  await once(restarted, "listening");
  t.after(() => new Promise((resolve) => restarted.close(resolve)));
  const loginUrl = `http://127.0.0.1:${restarted.address().port}/api/auth/admin-login`;
  const login = (credential) => json(loginUrl, {
    method: "POST", body: { username: "admin", ...credential },
  });
  assert.equal((await login({ password: "admin" })).response.status, 401);
  assert.equal((await login({ otp: totp.generate({ timestamp }) })).response.status, 401);
  timestamp += 30000;
  const admin = await login({ otp: totp.generate({ timestamp }) });
  assert.deepEqual(admin.body, { username: "admin", role: "admin" });
  assert.equal(readAdmin().totpSecret, replacement.body.secret);
});

test("admin can replace the default password while authenticator sign-in is enabled", async (t) => {
  const timestamp = 1700000000000;
  const { root, url, json: adminJson } = await fixture(t, { now: () => timestamp });
  const changePath = `${url}/api/admin/password`;
  const newPassword = "a replacement admin password";
  const change = (password, replacement = newPassword) => adminJson(changePath, {
    method: "POST", body: { password, newPassword: replacement },
  });
  const setup = await adminJson(`${url}/api/admin/totp`, { method: "POST", body: {} });
  const otp = new TOTP({ secret: setup.body.secret }).generate({ timestamp });
  assert.equal((await adminJson(`${url}/api/admin/totp/confirm`, {
    method: "POST", body: { otp },
  })).response.status, 200);

  assert.equal((await change("wrong")).body.code, "INVALID_ADMIN_PASSWORD");
  assert.equal((await change("admin", "short")).body.code, "INVALID_NEW_PASSWORD");
  assert.equal((await change("admin", `${newPassword}\n`)).body.code, "INVALID_NEW_PASSWORD");
  assert.equal((await change("admin")).response.status, 200);
  const adminFile = readFileSync(join(root, "data", "admin.json"), "utf8");
  assert.equal(adminFile.includes(newPassword), false);
  assert.equal(JSON.parse(adminFile).totpSecret, setup.body.secret);
  const login = (password) => json(`${url}/api/auth/admin-login`, {
    method: "POST", body: { username: "admin", password },
  });
  assert.equal((await login(newPassword)).response.status, 401);
  const disable = (password) => adminJson(`${url}/api/admin/totp/disable`, {
    method: "POST", body: { password },
  });
  assert.equal((await disable("admin")).body.code, "INVALID_ADMIN_PASSWORD");
  assert.equal((await disable(newPassword)).response.status, 200);
  assert.equal((await adminJson(`${url}/api/auth/session`)).response.status, 200);
  const disabled = JSON.parse(readFileSync(join(root, "data", "admin.json"), "utf8"));
  assert.equal(disabled.totpSecret, null);
  assert.equal(disabled.lastUsedTimeStep, null);
  assert.equal((await login("admin")).response.status, 401);
  assert.equal((await login(newPassword)).response.status, 200);

  const audit = readFileSync(join(root, "data", "audit-2023-11-15.json"), "utf8");
  assert.equal(audit.includes(newPassword), false);
  assert.deepEqual(JSON.parse(audit).map(({ action }) => action), [
    "login", "admin_authenticator_enabled", "admin_password_changed", "admin_authenticator_disabled", "login",
  ]);
});

test("admin authenticator reset requires the current password and confirmed replacement code", async (t) => {
  let timestamp = 1700000000000;
  const { root, url, json: adminJson } = await fixture(t, { now: () => timestamp });
  const setupPath = `${url}/api/admin/totp`;
  const readAdmin = () => JSON.parse(readFileSync(join(root, "data", "admin.json"), "utf8"));
  const confirm = (otp) => adminJson(`${setupPath}/confirm`, { method: "POST", body: { otp } });
  const setup = await adminJson(setupPath, { method: "POST", body: {} });
  const original = new TOTP({ secret: setup.body.secret });
  assert.equal((await confirm(original.generate({ timestamp }))).response.status, 200);

  const resetPath = `${setupPath}/reset`;
  assert.equal((await json(resetPath, { method: "POST", body: { password: "admin" } })).response.status, 401);
  const user = await adminJson(`${url}/api/admin/users`, { method: "POST", body: { username: "alice" } });
  const userLogin = await json(`${url}/api/auth/login`, {
    method: "POST", body: { username: "alice", otp: new TOTP({ secret: user.body.secret }).generate({ timestamp }) },
  });
  assert.equal((await json(resetPath, {
    method: "POST", headers: { Cookie: sessionCookie(userLogin) }, body: { password: "admin" },
  })).response.status, 403);
  const reset = (body) => adminJson(resetPath, { method: "POST", body });
  assert.equal((await reset({})).body.code, "INVALID_ADMIN_PASSWORD");
  assert.equal((await reset({ password: "wrong" })).body.code, "INVALID_ADMIN_PASSWORD");
  const expired = await reset({ password: "admin" });
  assert.equal(expired.response.status, 201);
  timestamp += 10 * 60 * 1000;
  const expiredCode = new TOTP({ secret: expired.body.secret }).generate({ timestamp });
  assert.equal((await confirm(expiredCode)).body.code, "SETUP_EXPIRED");
  assert.equal(readAdmin().totpSecret, setup.body.secret);
  const pending = await reset({ password: "admin" });
  assert.equal(pending.response.status, 201);
  assert.notEqual(pending.body.secret, setup.body.secret);
  const replacement = new TOTP({ secret: pending.body.secret });
  assert.equal(readAdmin().totpSecret, setup.body.secret);
  assert.equal((await confirm("wrong")).response.status, 401);
  assert.equal(readAdmin().totpSecret, setup.body.secret);
  assert.equal((await confirm(replacement.generate({ timestamp }))).response.status, 200);
  assert.equal(readAdmin().totpSecret, pending.body.secret);
  assert.equal(readAdmin().lastUsedTimeStep, Math.floor(timestamp / 30000));
  const login = (otp) => json(`${url}/api/auth/admin-login`, {
    method: "POST", body: { username: "admin", otp },
  });
  assert.equal((await login(replacement.generate({ timestamp }))).response.status, 401);
  do {
    timestamp += 30000;
  } while (replacement.validate({ token: original.generate({ timestamp }), timestamp, window: 1 }) !== null);
  assert.equal((await login(original.generate({ timestamp }))).response.status, 401);
  assert.equal((await login(replacement.generate({ timestamp }))).response.status, 200);
  const audit = JSON.parse(readFileSync(join(root, "data", "audit-2023-11-15.json"), "utf8"));
  assert.equal(audit.filter(({ action }) => action === "admin_authenticator_reset").length, 1);
});

test("repeated failed sign-ins are throttled", async (t) => {
  const { url } = await fixture(t, { authenticate: false });
  for (let attempt = 0; attempt < 10; attempt++) {
    const invalid = await json(`${url}/api/auth/login`, {
      method: "POST", body: { username: "unknown", otp: "000000" },
    });
    assert.equal(invalid.response.status, 401);
  }
  const limited = await json(`${url}/api/auth/login`, {
    method: "POST", body: { username: "unknown", otp: "000000" },
  });
  assert.equal(limited.response.status, 429);
});

test("service serves sign-in forms and redirects unsigned admin visits", async (t) => {
  const { url } = await fixture(t, { authenticate: false });
  const admin = await fetch(`${url}/admin`, { redirect: "manual" });
  assert.equal(admin.headers.get("location"), "/admin/login");
  for (const [route, field] of [["/login", "otp"], ["/admin/login", "password"]]) {
    const response = await fetch(url + route);
    assert.equal(response.status, 200);
    assert.match(await response.text(), new RegExp(`name="${field}"`));
  }
});

test("a six-digit code with a leading zero works within one step of clock skew", async (t) => {
  const vectorTime = 1111111109000;
  let timestamp = vectorTime + 60000;
  const initialUsers = JSON.stringify({ users: [{
    username: "vector",
    totpSecret: "GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ",
    lastUsedTimeStep: null,
  }] });
  const { root, url } = await fixture(t, { now: () => timestamp, initialUsers });
  assert.equal(readFileSync(join(root, "data", "users.json"), "utf8"), initialUsers);
  const attempt = (otp) => json(`${url}/api/auth/login`, {
    method: "POST",
    body: { username: "vector", otp },
  });
  // RFC 6238's SHA-1 vector is 07081804. Its six-digit form is 081804.
  assert.equal((await attempt("081804")).response.status, 401);
  timestamp = vectorTime + 30000;
  assert.equal((await attempt(81804)).response.status, 401);
  assert.equal((await attempt("081804")).response.status, 200);
});

test("admin enrollment attempts and signed-in sessions expire", async (t) => {
  let timestamp = 1700000000000;
  const { root, url, json: adminJson } = await fixture(t, { now: () => timestamp });
  const setup = await adminJson(`${url}/api/admin/totp`, { method: "POST", body: {} });
  assert.equal(setup.response.status, 201);
  timestamp += 10 * 60 * 1000;
  const expired = await adminJson(`${url}/api/admin/totp/confirm`, {
    method: "POST", body: { otp: new TOTP({ secret: setup.body.secret }).generate({ timestamp }) },
  });
  assert.equal(expired.body.code, "SETUP_EXPIRED");
  assert.equal(JSON.parse(readFileSync(join(root, "data", "admin.json"))).totpSecret, null);
  timestamp += (12 * 60 - 10) * 60 * 1000 - 1;
  assert.equal((await adminJson(`${url}/api/auth/session`)).response.status, 200);
  timestamp++;
  assert.equal((await adminJson(`${url}/api/auth/session`)).response.status, 401);
});

test("theme updates persist only for the signed-in account and preserve its credentials", async (t) => {
  const timestamp = 1700000000000;
  const { root, url, json: adminJson } = await fixture(t, { now: () => timestamp });
  const create = (username) => adminJson(`${url}/api/admin/users`, {
    method: "POST", body: { username },
  });
  const alice = (await create("alice")).body;
  await create("bob");
  const login = await json(`${url}/api/auth/login`, {
    method: "POST",
    body: { username: "alice", otp: new TOTP({ secret: alice.secret }).generate({ timestamp }) },
  });
  const headers = { Cookie: sessionCookie(login) };
  const path = `${url}/api/auth/preferences`;
  const update = (body) => json(path, { method: "PATCH", body, headers });
  assert.equal((await json(path, {
    method: "PATCH", body: { pageTheme: "ocean" },
  })).response.status, 401);
  assert.equal((await update({ username: "bob", pageTheme: "ocean" })).response.status, 400);
  assert.equal((await update({ pageTheme: "dark" })).response.status, 400);
  assert.deepEqual((await update({ pageTheme: "ocean" })).body, {
    pageTheme: "ocean", previewTheme: "studio",
  });
  assert.deepEqual((await update({ previewTheme: "dark" })).body, {
    pageTheme: "ocean", previewTheme: "dark",
  });
  const { users } = JSON.parse(readFileSync(join(root, "data", "users.json")));
  assert.deepEqual(users[0], {
    username: "alice", totpSecret: alice.secret,
    lastUsedTimeStep: Math.floor(timestamp / 30000),
    session: {
      tokenHash: createHash("sha256").update(headers.Cookie.split("=")[1]).digest("hex"),
      expiresAt: timestamp + 12 * 60 * 60 * 1000,
      renewUntil: timestamp + (12 * 60 + 30) * 60 * 1000,
    },
    preferences: { pageTheme: "ocean", previewTheme: "dark" },
  });
  assert.equal(users[1].preferences, undefined);
  const admin = await adminJson(path, { method: "PATCH", body: { pageTheme: "darcula" } });
  assert.equal(admin.response.status, 200);
  assert.deepEqual(admin.body, { pageTheme: "darcula", previewTheme: "studio" });
  const settings = JSON.parse(readFileSync(join(root, "data", "admin.json")));
  assert.deepEqual(settings.preferences, admin.body);
});

test("the development server keeps account and workspace files private", async (t) => {
  const root = mkdtempSync(join(tmpdir(), "mermaid-vite-"));
  const vite = await createViteServer({
    root,
    configFile: new URL("../vite.config.js", import.meta.url).pathname,
    logLevel: "silent",
    server: { host: "127.0.0.1", port: 0, watch: null, ws: false },
    optimizeDeps: { noDiscovery: true, include: [] },
  });
  t.after(async () => {
    await vite.close();
    rmSync(root, { recursive: true, force: true });
  });
  mkdirSync(join(root, "data", "saved"), { recursive: true });
  mkdirSync(join(root, "custom-data"));
  const privateFiles = [
    "data/admin.json", "custom-data/users.json", "custom-data/audit.json",
    "custom-data/audit-2023-11-15.json", "data/saved/demo.mmd",
  ];
  for (const file of privateFiles) {
    writeFileSync(join(root, file), "{}");
  }
  await vite.listen();
  const url = `http://127.0.0.1:${vite.httpServer.address().port}`;
  for (const file of privateFiles) {
    assert.equal((await fetch(`${url}/${file}`)).status, 403, file);
  }
});
