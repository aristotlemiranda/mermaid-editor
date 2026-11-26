import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { lstatSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { Secret, TOTP } from "otpauth";
import { themeOptions, themePreferences } from "../shared/theme-options.js";
import { productName } from "../shared/product.js";
import { atomicWrite, WorkspaceError } from "./workspace-store.js";
import { createGroups } from "./groups.js";

const usernamePattern = /^[a-z0-9][a-z0-9._-]{0,39}$/;
const secretPattern = /^[A-Z2-7]{32}$/;
const hashPattern = /^scrypt:([0-9a-f]{32}):([0-9a-f]{128})$/;
const defaultSessionConfig = { sessionHours: 12, graceMinutes: 30 };
const validStep = (step) =>
  step === null || (Number.isSafeInteger(step) && step >= 0);
export const normalizeUsername = (username) =>
  typeof username === "string" ? username.trim().toLowerCase() : "";

function readJsonFile(path) {
  if (!lstatSync(path).isFile()) throw new Error("Expected an account file.");
  return JSON.parse(readFileSync(path, "utf8"));
}

function writeJsonFile(path, value, options) {
  atomicWrite(path, JSON.stringify(value, null, 2) + "\n", options);
}

function initialize(path, initialValue) {
  try {
    return readJsonFile(path);
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
  try {
    writeJsonFile(path, initialValue(), { replace: false });
  } catch (error) {
    if (error.code !== "EEXIST") throw error;
  }
  return readJsonFile(path);
}

function sessionConfig(value) {
  const { sessionHours, graceMinutes } = value ?? {};
  if (!Number.isFinite(sessionHours) || sessionHours * 60 < 1 ||
      !Number.isInteger(graceMinutes) || graceMinutes < 1 ||
      sessionHours * 60 + graceMinutes > 365 * 24 * 60) {
    throw new WorkspaceError(400, "INVALID_SESSION_CONFIG",
      "Enter at least one minute for each interval and a combined limit of 365 days.");
  }
  return { sessionHours, graceMinutes };
}

export function hashAdminPassword(password) {
  const salt = randomBytes(16);
  return `scrypt:${salt.toString("hex")}:${scryptSync(password, salt, 64).toString("hex")}`;
}

function matchesPassword(password, passwordHash) {
  if (typeof password !== "string" || password.length > 256) return false;
  const [, salt, expected] = hashPattern.exec(passwordHash);
  return timingSafeEqual(
    scryptSync(password, Buffer.from(salt, "hex"), 64),
    Buffer.from(expected, "hex"),
  );
}

export function newSecret() {
  return new Secret({ size: 20 }).base32;
}

export function authenticator(username, secret) {
  return new TOTP({
    issuer: productName,
    label: username,
    algorithm: "SHA1",
    digits: 6,
    period: 30,
    secret,
  });
}

function matchingStep(account, otp, timestamp) {
  if (typeof otp !== "string" || !/^\d{6}$/.test(otp)) return null;
  const totp = authenticator(account.username, account.totpSecret);
  const delta = totp.validate({ token: otp, window: 1, timestamp });
  if (delta === null) return null;
  const step = Math.floor(timestamp / 30000) + delta;
  return step > (account.lastUsedTimeStep ?? -1) ? step : null;
}

export function createAccounts(dataDir) {
  const adminPath = resolve(dataDir, "admin.json");
  const usersPath = resolve(dataDir, "users.json");
  const configPath = resolve(dataDir, "session-config.json");
  let config = sessionConfig({
    ...defaultSessionConfig,
    ...initialize(configPath, () => defaultSessionConfig),
  });
  const admin = initialize(adminPath, () => ({
    username: "admin",
    passwordHash: hashAdminPassword("admin"),
    totpSecret: null,
    lastUsedTimeStep: null,
  }));
  if (admin && !Object.hasOwn(admin, "totpSecret") && !Object.hasOwn(admin, "lastUsedTimeStep")) {
    admin.totpSecret = null;
    admin.lastUsedTimeStep = null;
  }
  if (!admin || typeof admin.username !== "string" || !usernamePattern.test(admin.username) ||
      typeof admin.passwordHash !== "string" || !hashPattern.test(admin.passwordHash) ||
      !validStep(admin.lastUsedTimeStep) ||
      (admin.totpSecret === null
        ? admin.lastUsedTimeStep !== null
        : typeof admin.totpSecret !== "string" || !secretPattern.test(admin.totpSecret))) {
    throw new Error("Invalid admin.json. Check its structure in the README.");
  }

  const data = initialize(usersPath, () => ({ users: [] }));
  const names = new Set([admin.username]);
  if (!Array.isArray(data?.users)) throw new Error("Invalid users.json.");
  for (const user of data.users) {
    if (!user || typeof user.username !== "string" || !usernamePattern.test(user.username) ||
        names.has(user.username) || typeof user.totpSecret !== "string" ||
        !secretPattern.test(user.totpSecret) || !validStep(user.lastUsedTimeStep)) {
      throw new Error("Invalid users.json.");
    }
    names.add(user.username);
  }

  function updateAdmin(fields) {
    writeJsonFile(adminPath, { ...admin, ...fields });
    Object.assign(admin, fields);
  }

  function getUser(username) {
    const normalized = normalizeUsername(username);
    return data.users.find((user) => user.username === normalized);
  }

  function updateUser(user, fields) {
    const users = data.users.map((entry) =>
      entry === user ? { ...user, ...fields } : entry);
    writeJsonFile(usersPath, { ...data, users });
    data.users = users;
  }

  function getAccount({ role, username }) {
    if (role === "admin") return admin;
    const user = getUser(username);
    if (!user) throw new WorkspaceError(401, "SIGN_IN_REQUIRED", "Sign in again.");
    return user;
  }

  const groups = createGroups(data, (changes) => {
    writeJsonFile(usersPath, { ...data, ...changes });
    Object.assign(data, changes);
  });
  const permissions = (identity) => groups.permissions(identity, getAccount(identity));

  return {
    adminUsername: admin.username,
    adminEnrolled: () => admin.totpSecret !== null,
    verifyAdminPassword: (password) => matchesPassword(password, admin.passwordHash),
    changeAdminPassword(password) {
      if (typeof password !== "string" || password.length < 12 || password.length > 256 ||
          !password.trim() || /[\r\n]/.test(password)) {
        throw new WorkspaceError(400, "INVALID_NEW_PASSWORD", "Enter a new password of 12 to 256 characters on one line.");
      }
      updateAdmin({ passwordHash: hashAdminPassword(password) });
    },
    listUsers: () => data.users.map(({ username }) => username).sort(),
    getUser,
    groups,
    permissions,
    sessionConfig: () => config,
    saveSessionConfig(changes) {
      const updated = sessionConfig(changes);
      writeJsonFile(configPath, updated);
      config = updated;
      return updated;
    },
    readSession(identity) {
      if (identity.role === "admin") return readJsonFile(adminPath)?.session;
      return readJsonFile(usersPath)?.users?.find(
        (user) => user.username === identity.username,
      )?.session;
    },
    saveSession(identity, session) {
      if (identity.role === "admin") updateAdmin({ session });
      else updateUser(getAccount(identity), { session });
    },
    preferences(identity) {
      return themePreferences(getAccount(identity).preferences);
    },
    savePreferences(identity, changes) {
      const entries = Object.entries(changes);
      if (!entries.length || entries.some(([key, value]) =>
        !Object.hasOwn(themeOptions, key) || !themeOptions[key].includes(value))) {
        throw new WorkspaceError(400, "INVALID_THEME", "Choose a supported Page or Diagram theme.");
      }
      const account = getAccount(identity);
      const preferences = { ...themePreferences(account.preferences), ...changes };
      if (identity.role === "admin") updateAdmin({ preferences });
      else updateUser(account, { preferences });
      return preferences;
    },
    addUser(value, identity) {
      const username = normalizeUsername(value);
      if (!usernamePattern.test(username))
        throw new WorkspaceError(400, "INVALID_USERNAME",
          "Use 1 to 40 letters, numbers, dots, underscores, or hyphens. Start with a letter or number.");
      if (names.has(username))
        throw new WorkspaceError(409, "USERNAME_EXISTS", "That username is already in use.");
      const user = { username, totpSecret: newSecret(), lastUsedTimeStep: null };
      // A delegated creator receives the new account's setup key.
      if (!groups.canAssignDefault(permissions(identity))) user.groupIds = [];
      const users = [...data.users, user];
      writeJsonFile(usersPath, { ...data, users });
      data.users = users;
      names.add(username);
      return user;
    },
    removeUser(value) {
      const user = getUser(value);
      if (!user) throw new WorkspaceError(404, "NOT_FOUND", "That user does not exist.");
      const users = data.users.filter((entry) => entry !== user);
      writeJsonFile(usersPath, { ...data, users });
      data.users = users;
      names.delete(user.username);
      return user.username;
    },
    verify({ username, password, otp }, adminOnly, timestamp) {
      const normalized = normalizeUsername(username);
      if (normalized === admin.username) {
        if (admin.totpSecret === null)
          return adminOnly && matchesPassword(password, admin.passwordHash) ? "admin" : null;
        const step = matchingStep(admin, otp, timestamp);
        if (step === null) return null;
        updateAdmin({ lastUsedTimeStep: step });
        return "admin";
      }
      if (adminOnly) return null;
      const user = getUser(normalized);
      if (!user) return null;
      const step = matchingStep(user, otp, timestamp);
      if (step === null) return null;
      updateUser(user, { lastUsedTimeStep: step });
      return "user";
    },
    setAdminTotp(secret, otp, timestamp) {
      const step = matchingStep({ ...admin, totpSecret: secret, lastUsedTimeStep: null }, otp, timestamp);
      if (step === null) return false;
      updateAdmin({ totpSecret: secret, lastUsedTimeStep: step });
      return true;
    },
    disableAdminTotp() {
      updateAdmin({ totpSecret: null, lastUsedTimeStep: null });
    },
  };
}
