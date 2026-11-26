import { createHash, randomBytes } from "node:crypto";
import QRCode from "qrcode";
import { authenticator, createAccounts, newSecret, normalizeUsername } from "./accounts.js";
import { createAuditStore } from "./audit-store.js";
import { WorkspaceError } from "./workspace-store.js";

const minuteMs = 60 * 1000;
const setupLifetime = 10 * 60 * 1000;
const attemptWindow = 60 * 1000;
const maxFailedAttempts = 10;

function invalidLogin() {
  return new WorkspaceError(401, "INVALID_LOGIN", "The credentials or authenticator code are invalid.");
}

function attemptLimit(now) {
  let failures = 0;
  let expiresAt = 0;
  return {
    check() {
      if (now() >= expiresAt) {
        failures = 0;
        expiresAt = 0;
      }
      if (failures >= maxFailedAttempts)
        throw new WorkspaceError(429, "TOO_MANY_ATTEMPTS", "Too many attempts. Try again in a minute.");
    },
    fail() {
      if (failures === 0) expiresAt = now() + attemptWindow;
      failures++;
    },
  };
}

function sessionCookie(request) {
  return `mermaid_session_${request.socket.localPort}`;
}

function sessionCookieAttributes(request) {
  return `Path=/; HttpOnly; SameSite=Strict${request.socket.encrypted ? "; Secure" : ""}`;
}

function sessionToken(request) {
  const prefix = `${sessionCookie(request)}=`;
  const value = request.headers.cookie?.split(";").map((part) => part.trim())
    .find((part) => part.startsWith(prefix))?.slice(prefix.length);
  return /^[a-zA-Z0-9_-]{43}$/.test(value ?? "") ? value : undefined;
}

function hashToken(token) {
  return createHash("sha256").update(token).digest("hex");
}

async function enrollment(username, secret) {
  const uri = authenticator(username, secret).toString();
  const qr = await QRCode.toDataURL(uri, { scale: 6, errorCorrectionLevel: "M" });
  return { username, secret, qr };
}

export function createAuth(dataDir, now = Date.now, audit = createAuditStore(dataDir, now)) {
  const accounts = createAccounts(dataDir);
  const sessions = new Map();
  const loginAttempts = attemptLimit(now);
  const setupAttempts = attemptLimit(now);
  const passwordAttempts = attemptLimit(now);

  function requireAdminPassword(password) {
    passwordAttempts.check();
    if (!accounts.verifyAdminPassword(password)) {
      passwordAttempts.fail();
      throw new WorkspaceError(401, "INVALID_ADMIN_PASSWORD", "The current administrator password is incorrect.");
    }
  }

  function startAdminEnrollment(session, reset = false) {
    const secret = newSecret();
    session.pending = { secret, reset, expiresAt: now() + setupLifetime };
    return enrollment(accounts.adminUsername, secret);
  }

  function getSession(request, { allowRenewal = false } = {}) {
    const token = sessionToken(request);
    if (!token) return null;
    const tokenHash = hashToken(token);
    const session = sessions.get(tokenHash);
    if (!session) return null;
    const timestamp = now();
    const stored = accounts.readSession(session.identity);
    if (stored?.tokenHash !== tokenHash ||
        stored.expiresAt !== session.expiresAt || stored.renewUntil !== session.renewUntil ||
        session.renewUntil <= timestamp) {
      sessions.delete(tokenHash);
      return null;
    }
    return allowRenewal || session.expiresAt > timestamp ? session : null;
  }

  function requireSession(request, adminOnly = false) {
    const session = getSession(request);
    if (!session)
      throw new WorkspaceError(401, "SIGN_IN_REQUIRED", "Sign in to use the workspace.");
    if (adminOnly && session.identity.role !== "admin")
      throw new WorkspaceError(403, "ADMIN_REQUIRED", "Administrator access is required.");
    return session;
  }

  function requirePermission(request, ...required) {
    const session = requireSession(request);
    const permissions = accounts.permissions(session.identity);
    if (!required.some((key) => permissions.includes(key)))
      throw new WorkspaceError(403, "PERMISSION_REQUIRED", "Your account does not have permission for this action.");
    return session;
  }

  function issueSession(request, response, identity, token) {
    const timestamp = now();
    const { sessionHours, graceMinutes } = accounts.sessionConfig();
    const expiresAt = timestamp + Math.round(sessionHours * 60 * minuteMs);
    const renewUntil = expiresAt + graceMinutes * minuteMs;
    const tokenHash = hashToken(token);
    accounts.saveSession(identity, { tokenHash, expiresAt, renewUntil });
    const previous = sessionToken(request);
    if (previous) sessions.delete(hashToken(previous));
    for (const [hash, session] of sessions) {
      if (session.identity.username === identity.username || session.renewUntil <= timestamp)
        sessions.delete(hash);
    }
    const session = { identity, tokenHash, expiresAt, renewUntil };
    sessions.set(tokenHash, session);
    response.setHeader("Set-Cookie", `${sessionCookie(request)}=${token}; ${sessionCookieAttributes(request)}; Max-Age=${Math.ceil((renewUntil - timestamp) / 1000)}`);
    return session;
  }

  function sessionWindow(session) {
    const timestamp = now();
    return {
      expiresIn: Math.max(0, session.expiresAt - timestamp),
      renewFor: Math.max(0, session.renewUntil - timestamp),
    };
  }

  async function handle(request, response, path, { readJson, sendJson }) {
    const method = request.method;
    const send = (status, value) => {
      sendJson(response, status, value);
      return true;
    };
    if (method === "GET" && path === "/api/auth/session") {
      const { identity } = requireSession(request);
      return send(200, { ...identity, permissions: accounts.permissions(identity) });
    }
    if (method === "GET" && path === "/api/auth/session/window") {
      const session = getSession(request, { allowRenewal: true });
      if (!session)
        throw new WorkspaceError(401, "SESSION_EXPIRED", "Session expired. Sign in again.");
      return send(200, sessionWindow(session));
    }
    if (method === "POST" && path === "/api/auth/session/renew") {
      await readJson(request);
      const session = getSession(request, { allowRenewal: true });
      if (!session)
        throw new WorkspaceError(401, "SESSION_EXPIRED", "Session expired. Sign in again.");
      if (session.expiresAt > now())
        return send(409, { error: "This session is still active.", code: "SESSION_NOT_DUE", ...sessionWindow(session) });
      return send(200, sessionWindow(issueSession(request, response, session.identity, sessionToken(request))));
    }
    if (method === "PATCH" && path === "/api/auth/preferences") {
      requireSession(request);
      const changes = await readJson(request);
      const { identity } = requireSession(request);
      return send(200, accounts.savePreferences(identity, changes));
    }
    if (method === "POST" && path === "/api/auth/logout") {
      await readJson(request);
      const session = getSession(request, { allowRenewal: true });
      if (session) {
        accounts.saveSession(session.identity, null);
        sessions.delete(session.tokenHash);
        audit.record(session.identity, "logout");
      }
      response.setHeader("Set-Cookie", `${sessionCookie(request)}=; ${sessionCookieAttributes(request)}; Max-Age=0`);
      return send(200, {});
    }
    if (method === "POST" && ["/api/auth/login", "/api/auth/admin-login"].includes(path)) {
      const body = await readJson(request);
      loginAttempts.check();
      const role = accounts.verify(body, path === "/api/auth/admin-login", now());
      if (!role) {
        loginAttempts.fail();
        throw invalidLogin();
      }
      const identity = { username: normalizeUsername(body.username), role };
      issueSession(request, response, identity, randomBytes(32).toString("base64url"));
      audit.record(identity, "login");
      return send(200, identity);
    }
    if (!path.startsWith("/api/admin/")) return false;

    if (path === "/api/admin/users" && method === "GET") {
      requirePermission(request, "addUser", "deleteUser");
      return send(200, { users: accounts.listUsers() });
    }
    if (path === "/api/admin/users" && method === "POST") {
      requirePermission(request, "addUser");
      const body = await readJson(request);
      const { identity } = requirePermission(request, "addUser");
      const { username, totpSecret } = accounts.addUser(body.username, identity);
      audit.record(identity, "user_created", { targetUsername: username });
      return send(201, await enrollment(username, totpSecret));
    }
    const userPath = path.match(/^\/api\/admin\/users\/([a-z0-9._-]+)$/i);
    if (userPath && method === "DELETE") {
      const { identity } = requirePermission(request, "deleteUser");
      const username = accounts.removeUser(userPath[1]);
      for (const [hash, active] of sessions) {
        if (active.identity.username === username) sessions.delete(hash);
      }
      audit.record(identity, "user_removed", { targetUsername: username });
      return send(200, { users: accounts.listUsers() });
    }

    requireSession(request, true);
    const groupPath = path.match(/^\/api\/admin\/groups\/([a-z0-9-]+)$/);
    if (path === "/api/admin/groups" && method === "GET")
      return send(200, { groups: accounts.groups.list(), users: accounts.listUsers() });
    if ((path === "/api/admin/groups" && method === "POST") || (groupPath && method === "PUT")) {
      const input = await readJson(request);
      const { identity } = requireSession(request, true);
      const group = accounts.groups.save(groupPath?.[1], input);
      audit.record(identity, groupPath ? "group_updated" : "group_created", { groupName: group.name });
      return send(groupPath ? 200 : 201, group);
    }
    if (groupPath && method === "DELETE") {
      const { identity } = requireSession(request, true);
      const group = accounts.groups.remove(groupPath[1]);
      audit.record(identity, "group_deleted", { groupName: group.name });
      return send(200, { ok: true });
    }
    if (path === "/api/admin/session-config" && method === "GET")
      return send(200, accounts.sessionConfig());
    if (path === "/api/admin/session-config" && method === "PUT") {
      const changes = await readJson(request);
      const { identity } = requireSession(request, true);
      const previous = accounts.sessionConfig();
      const config = accounts.saveSessionConfig(changes);
      if (previous.sessionHours !== config.sessionHours || previous.graceMinutes !== config.graceMinutes)
        audit.record(identity, "session_settings_updated", { previousSettings: previous, newSettings: config });
      return send(200, config);
    }
    const body = method === "POST" ? await readJson(request) : null;
    const session = requireSession(request, true);
    const userEnrollment = path.match(/^\/api\/admin\/users\/([a-z0-9._-]+)\/enrollment$/);
    if (userEnrollment && method === "GET") {
      const user = accounts.getUser(userEnrollment[1]);
      if (!user) throw new WorkspaceError(404, "NOT_FOUND", "That user does not exist.");
      return send(200, await enrollment(user.username, user.totpSecret));
    }
    if (method === "POST" && path === "/api/admin/password") {
      requireAdminPassword(body.password);
      accounts.changeAdminPassword(body.newPassword);
      delete session.pending;
      audit.record(session.identity, "admin_password_changed");
      return send(200, {});
    }
    if (method === "POST" && ["/api/admin/totp/reset", "/api/admin/totp/disable"].includes(path)) {
      requireAdminPassword(body.password);
      if (!accounts.adminEnrolled()) {
        throw new WorkspaceError(409, "TOTP_DISABLED", "The administrator authenticator is already disabled.");
      }
      if (path === "/api/admin/totp/reset")
        return send(201, await startAdminEnrollment(session, true));
      accounts.disableAdminTotp();
      delete session.pending;
      audit.record(session.identity, "admin_authenticator_disabled");
      return send(200, {});
    }
    if (method === "POST" && path === "/api/admin/totp") {
      if (accounts.adminEnrolled())
        throw new WorkspaceError(409, "TOTP_ENABLED", "The administrator already uses an authenticator.");
      return send(201, await startAdminEnrollment(session));
    }
    if (method === "POST" && path === "/api/admin/totp/confirm") {
      const { pending } = session;
      if (accounts.adminEnrolled() && !pending?.reset)
        throw new WorkspaceError(409, "TOTP_ENABLED", "The administrator already uses an authenticator.");
      if (!pending || pending.expiresAt <= now()) {
        delete session.pending;
        throw new WorkspaceError(400, "SETUP_EXPIRED", "Start authenticator setup again.");
      }
      setupAttempts.check();
      if (!accounts.setAdminTotp(pending.secret, body.otp, now())) {
        setupAttempts.fail();
        throw invalidLogin();
      }
      delete session.pending;
      for (const [token, other] of sessions) {
        if (other !== session && other.identity.role === "admin") sessions.delete(token);
      }
      audit.record(session.identity, pending.reset ? "admin_authenticator_reset" : "admin_authenticator_enabled");
      return send(200, {});
    }
    return false;
  }

  return {
    handle, getSession, requireSession, requirePermission,
    adminEnrolled: accounts.adminEnrolled,
    permissions: accounts.permissions,
    preferences: accounts.preferences,
    sessionWindow,
  };
}
