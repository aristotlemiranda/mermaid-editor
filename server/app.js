import { createServer } from "node:http";
import { createServer as createSecureServer } from "node:https";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { createWorkspaceStore, defaultDataDir, WorkspaceError } from "./workspace-store.js";
import { createAuth } from "./auth.js";
import { createAuditStore } from "./audit-store.js";
import { adminPage, auditPage, loginPage } from "./account-pages.js";

const defaultDistDir = fileURLToPath(new URL("../dist", import.meta.url));
const browserScripts = new Map([
  ["/account-client.js", readFileSync(new URL("./account-client.js", import.meta.url))],
  ["/session-client.js", readFileSync(new URL("./session-client.js", import.meta.url))],
  ["/profile-client.js", readFileSync(new URL("../shared/profile-client.js", import.meta.url))],
]);
const accountCsp = "default-src 'none'; script-src 'self'; style-src 'unsafe-inline'; img-src data:; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'";
const maxBodyBytes = 1024 * 1024;

function validateRequest(request, networkAccess) {
  const host = request.headers.host;
  const { encrypted, localAddress, localPort: port } = request.socket;
  const protocol = encrypted ? "https" : "http";
  const defaultPort = encrypted ? 443 : 80;
  const allowedAddresses = networkAccess && localAddress !== "127.0.0.1"
    ? [localAddress]
    : ["127.0.0.1", "localhost"];
  if (!allowedAddresses.some(
    (address) => host === `${address}:${port}` || (port === defaultPort && host === address),
  ))
    throw new WorkspaceError(
      400,
      "INVALID_HOST",
      "Use the local workspace address.",
    );
  const origin = request.headers.origin;
  if (origin !== undefined && origin !== `${protocol}://${host}`)
    throw new WorkspaceError(
      400,
      "INVALID_ORIGIN",
      "The workspace only accepts requests from its own origin.",
    );
  if (
    !["GET", "HEAD"].includes(request.method) &&
    request.headers["sec-fetch-site"] === "cross-site"
  ) {
    throw new WorkspaceError(
      400,
      "INVALID_ORIGIN",
      "Cross-site changes are not allowed.",
    );
  }
}

function readJson(request) {
  if (
    !/^application\/json(?:\s*;|$)/i.test(request.headers["content-type"] || "")
  ) {
    request.resume();
    return Promise.reject(
      new WorkspaceError(
        400,
        "INVALID_JSON",
        "Send a JSON object with Content-Type application/json.",
      ),
    );
  }
  if (Number(request.headers["content-length"]) > maxBodyBytes) {
    request.resume();
    return Promise.reject(
      new WorkspaceError(
        400,
        "BODY_TOO_LARGE",
        "The request body is too large.",
      ),
    );
  }
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    let exceeded = false;
    request.on("data", (chunk) => {
      size += chunk.length;
      if (size > maxBodyBytes) {
        if (!exceeded)
          reject(
            new WorkspaceError(
              400,
              "BODY_TOO_LARGE",
              "The request body is too large.",
            ),
          );
        exceeded = true;
        chunks.length = 0;
      } else if (!exceeded) chunks.push(chunk);
    });
    request.on("end", () => {
      if (exceeded) return;
      try {
        const value = JSON.parse(Buffer.concat(chunks).toString("utf8"));
        if (!value || typeof value !== "object" || Array.isArray(value))
          throw new Error("Expected object");
        resolve(value);
      } catch {
        reject(
          new WorkspaceError(
            400,
            "INVALID_JSON",
            "The request must contain a valid JSON object.",
          ),
        );
      }
    });
    request.on("error", reject);
    request.on("aborted", () =>
      reject(
        new WorkspaceError(400, "INVALID_JSON", "The request was interrupted."),
      ),
    );
  });
}

function sendJson(response, status, value) {
  response.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
  });
  response.end(JSON.stringify(value));
}

function redirect(response, location) {
  response.writeHead(302, { Location: location, "Cache-Control": "no-store" });
  response.end();
}

function sendPage(response, html, csp) {
  response.writeHead(200, {
    "Content-Type": "text/html; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
    ...(csp ? { "Content-Security-Policy": csp } : {}),
  });
  response.end(html);
}

function withSessionPrompt(html, { expiresIn, renewFor }, signIn, resume) {
  return html.replace("<head>", `<head>
    <script defer src="/session-client.js" data-expires-in="${expiresIn}"
      data-renew-for="${renewFor}" data-sign-in="${signIn}" data-resume="${resume}"></script>`);
}

function decodePart(value) {
  try {
    return decodeURIComponent(value);
  } catch {
    throw new WorkspaceError(
      400,
      "INVALID_PATH",
      "The request path is invalid.",
    );
  }
}

function listingOptions(params) {
  const options = {};
  for (const key of [
    "draftLimit",
    "draftOffset",
    "savedLimit",
    "savedOffset",
  ]) {
    if (!params.has(key)) continue;
    const value = params.get(key);
    if (!/^\d+$/.test(value))
      throw new WorkspaceError(
        400,
        "INVALID_PAGINATION",
        "Page values must be non-negative integers.",
      );
    options[key] = Number(value);
  }
  for (const key of ["draftQuery", "savedQuery"])
    if (params.has(key)) options[key] = params.get(key);
  return options;
}

export function createApp({
  dataDir = process.env.MERMAID_DATA_DIR || defaultDataDir,
  store = createWorkspaceStore({ dataDir }),
  distDir = defaultDistDir,
  now,
  networkAccess = false,
} = {}) {
  const audit = createAuditStore(dataDir, now);
  const auth = createAuth(dataDir, now, audit);
  return async (request, response) => {
    try {
      validateRequest(request, networkAccess);
      const url = new URL(request.url, "http://localhost");
      const path = url.pathname;
      const method = request.method;
      if (await auth.handle(request, response, path, { readJson, sendJson })) return;
      if (method === "GET") {
        const script = browserScripts.get(path);
        if (script) {
          response.writeHead(200, {
            "Content-Type": "text/javascript; charset=utf-8",
            "Cache-Control": "no-store",
            "X-Content-Type-Options": "nosniff",
          });
          return response.end(script);
        }
        if (path === "/login" || path === "/admin/login") {
          const admin = path === "/admin/login";
          const session = auth.getSession(request);
          if (session && (!admin || session.identity.role === "admin"))
            return redirect(response, admin ? "/admin" : "/");
          const expired = url.searchParams.get("reason") === "session-expired";
          let html = loginPage(admin, auth.adminEnrolled(), expired);
          const renewable = auth.getSession(request, { allowRenewal: true });
          if (!expired && renewable && !session) {
            const resume = admin && renewable.identity.role === "admin" ? "/admin" : "/";
            html = withSessionPrompt(html, auth.sessionWindow(renewable), path, resume);
          }
          return sendPage(response, html, accountCsp);
        }
        if (path === "/admin" || path === "/admin/audit") {
          const session = auth.getSession(request);
          if (!session) {
            const renewable = auth.getSession(request, { allowRenewal: true });
            return redirect(response, renewable?.identity.role === "user" ? "/login" : "/admin/login");
          }
          const { username } = session.identity;
          const { pageTheme } = auth.preferences(session.identity);
          const permissions = auth.permissions(session.identity);
          const isAdmin = session.identity.role === "admin";
          const canManageUsers = permissions.includes("addUser") || permissions.includes("deleteUser");
          const isAudit = path === "/admin/audit";
          if (isAudit) auth.requirePermission(request, "viewAudit");
          else if (!canManageUsers) auth.requireSession(request, true);
          const page = isAudit
            ? auditPage(audit.page({
              date: url.searchParams.get("date") ?? undefined,
              offset: url.searchParams.get("offset") ?? undefined,
            }), { username, pageTheme, canManageUsers })
            : adminPage(auth.adminEnrolled(), username, pageTheme, { isAdmin, permissions });
          return sendPage(response, withSessionPrompt(
            page, auth.sessionWindow(session), isAdmin ? "/admin/login" : "/login", "",
          ), accountCsp);
        }
        if (path === "/" || path === "/index.html") {
          const session = auth.getSession(request);
          if (!session) return redirect(response, "/login");
          const { pageTheme, previewTheme } = auth.preferences(session.identity);
          const html = readFileSync(join(distDir, "index.html"), "utf8").replace(
            "<head>",
            `<head><meta name="mermaid-account-themes" content="${pageTheme} ${previewTheme}">`,
          );
          return sendPage(response, withSessionPrompt(html, auth.sessionWindow(session), "/login", ""));
        }
      }
      const workspaceSession = /^\/api\/(?:workspace$|drafts(?:\/|$)|saved(?:\/|$))/.test(path)
        ? auth.requireSession(request)
        : null;
      const record = (action, details) => audit.record(workspaceSession.identity, action, details);
      if (method === "GET" && path === "/api/workspace")
        return sendJson(
          response,
          200,
          {
            ...store.workspace(listingOptions(url.searchParams)),
            permissions: auth.permissions(workspaceSession.identity),
          },
        );
      if (method === "POST" && path === "/api/drafts") {
        const draft = store.createDraft(await readJson(request));
        record("draft_created", { draftId: draft.id });
        return sendJson(response, 201, draft);
      }
      let match = path.match(/^\/api\/drafts\/([^/]+)$/);
      if (match && method === "GET")
        return sendJson(response, 200, store.getDraft(decodePart(match[1])));
      if (match && method === "PUT")
        return sendJson(
          response,
          200,
          store.updateDraft(decodePart(match[1]), await readJson(request), record),
        );
      if (match && method === "DELETE") {
        auth.requirePermission(request, "deleteDraft");
        store.deleteDraft(decodePart(match[1]), record);
        return sendJson(response, 200, { ok: true });
      }
      match = path.match(/^\/api\/drafts\/([^/]+)\/save$/);
      if (match && method === "POST")
        return sendJson(
          response,
          200,
          store.saveDraft(decodePart(match[1]), await readJson(request), record),
        );
      match = path.match(/^\/api\/saved\/([^/]+)$/);
      if (match && method === "GET")
        return sendJson(response, 200, store.getSaved(decodePart(match[1])));
      if (match && method === "DELETE") {
        auth.requirePermission(request, "deleteSaved");
        store.deleteSaved(decodePart(match[1]), record);
        return sendJson(response, 200, { ok: true });
      }
      match = path.match(/^\/api\/saved\/([^/]+)\/open$/);
      if (match && method === "POST") {
        await readJson(request);
        return sendJson(response, 200, store.openSaved(decodePart(match[1]), record));
      }
      throw new WorkspaceError(
        404,
        "NOT_FOUND",
        "The requested resource was not found.",
      );
    } catch (error) {
      request.resume();
      const safeError =
        error instanceof WorkspaceError
          ? error
          : new WorkspaceError(
              500,
              "IO_ERROR",
              "The local workspace could not complete the request.",
            );
      if (!response.destroyed && !response.headersSent)
        sendJson(response, safeError.status, {
          error: safeError.message,
          code: safeError.code,
        });
    }
  };
}

export function createWorkspaceServer({ tls, ...options } = {}) {
  const app = createApp(options);
  return tls ? createSecureServer(tls, app) : createServer(app);
}
