import { lstatSync, readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import { atomicWrite, WorkspaceError } from "./workspace-store.js";

const pageSize = 50;
const dailyFile = /^audit-(\d{4}-\d{2}-\d{2})\.json$/;
const singaporeTime = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Singapore",
  year: "numeric", month: "2-digit", day: "2-digit",
  hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23",
});

function formatSingaporeTime(instant) {
  const { year, month, day, hour, minute, second } = Object.fromEntries(
    singaporeTime.formatToParts(instant).map(({ type, value }) => [type, value]),
  );
  return `${year}-${month}-${day} ${hour}:${minute}:${second}`;
}

function validDate(date) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const midnight = new Date(`${date}T00:00:00Z`);
  return Number.isFinite(midnight.getTime()) && midnight.toISOString().startsWith(`${date}T`);
}

function readEntries(path) {
  try {
    if (!lstatSync(path).isFile()) throw new Error("Expected an audit file.");
    const entries = JSON.parse(readFileSync(path, "utf8"));
    if (!Array.isArray(entries) || entries.some((entry) => !Number.isFinite(Date.parse(entry?.timestamp))))
      throw new Error("Expected an array of audit events.");
    return entries;
  } catch (error) {
    if (error.code === "ENOENT") return [];
    throw new WorkspaceError(500, "AUDIT_UNAVAILABLE", "The local audit log could not be read.");
  }
}

function readHistory(path) {
  try {
    return { entries: readEntries(path), unavailable: false };
  } catch (error) {
    if (error.code !== "AUDIT_UNAVAILABLE") throw error;
    return { entries: [], unavailable: true };
  }
}

function describeSettings({ sessionHours, graceMinutes }) {
  return `${sessionHours} h session, ${graceMinutes} min grace`;
}

function describeAction({
  username, role, action, draftId, fileName, targetUsername, groupName, previousSettings, newSettings,
}) {
  const actor = role === "admin" ? "Admin" : username;
  const draft = fileName ? `draft for "${fileName}"` : `draft "${draftId}"`;
  switch (action) {
    case "login": return `${actor} signed in`;
    case "logout": return `${actor} signed out`;
    case "draft_created": return `${actor} created ${draft}`;
    case "draft_updated": return `${actor} updated ${draft}`;
    case "draft_deleted": return `${actor} deleted ${draft}`;
    case "file_created": return `${actor} created file "${fileName}"`;
    case "file_updated": return `${actor} updated file "${fileName}"`;
    case "file_deleted": return `${actor} deleted file "${fileName}"`;
    case "user_created": return `${actor} created user "${targetUsername}"`;
    case "user_removed": return `${actor} deleted user "${targetUsername}"`;
    case "group_created": return `${actor} created group "${groupName}"`;
    case "group_updated": return `${actor} updated group "${groupName}"`;
    case "group_deleted": return `${actor} deleted group "${groupName}"`;
    case "admin_authenticator_enabled": return `${actor} enabled their authenticator`;
    case "admin_authenticator_disabled": return `${actor} disabled their authenticator`;
    case "admin_authenticator_reset": return `${actor} reset their authenticator`;
    case "admin_password_changed": return `${actor} changed their password`;
    case "session_settings_updated": {
      const summary = `${actor} updated session settings`;
      return previousSettings && newSettings
        ? `${summary} from ${describeSettings(previousSettings)} to ${describeSettings(newSettings)}`
        : summary;
    }
    default: return `${actor} ${action}`;
  }
}

export function createAuditStore(dataDir, now = Date.now) {
  const legacyPath = resolve(dataDir, "audit.json");
  const pathForDate = (date) => resolve(dataDir, `audit-${date}.json`);

  return {
    record({ username, role }, action, {
      draftId, fileName, targetUsername, groupName, previousSettings, newSettings,
    } = {}) {
      try {
        // The workspace operation has already completed when this is called.
        const instant = now();
        const date = formatSingaporeTime(instant).slice(0, 10);
        const path = pathForDate(date);
        const entries = readEntries(path);
        const event = {
          timestamp: new Date(instant).toISOString(), username, role, action,
          draftId, fileName, targetUsername, groupName, previousSettings, newSettings,
        };
        entries.push({ ...event, description: describeAction(event) });
        atomicWrite(path, JSON.stringify(entries, null, 2) + "\n");
      } catch {
        console.warn("Could not write to the local audit log.");
      }
    },
    page({ date: selectedDate, offset: value = "0" } = {}) {
      if (selectedDate !== undefined && !validDate(selectedDate))
        throw new WorkspaceError(400, "INVALID_AUDIT_DATE", "Select a Singapore date in YYYY-MM-DD format.");
      const offset = Number(value);
      if (!/^\d+$/.test(value) || !Number.isSafeInteger(offset))
        throw new WorkspaceError(400, "INVALID_PAGINATION", "Page offset must be a non-negative integer.");

      const legacy = readHistory(legacyPath);
      const availableDates = new Set();
      for (const file of readdirSync(dataDir, { withFileTypes: true })) {
        const date = dailyFile.exec(file.name)?.[1];
        if (file.isFile() && date && validDate(date)) availableDates.add(date);
      }
      const legacyByDate = new Map();
      for (const entry of legacy.entries) {
        const date = formatSingaporeTime(Date.parse(entry.timestamp)).slice(0, 10);
        availableDates.add(date);
        if (!legacyByDate.has(date)) legacyByDate.set(date, []);
        legacyByDate.get(date).push(entry);
      }
      const dates = [...availableDates].sort().reverse();
      const date = selectedDate ?? dates[0] ?? formatSingaporeTime(now()).slice(0, 10);
      const daily = readHistory(pathForDate(date));
      const entries = [...(legacyByDate.get(date) ?? []), ...daily.entries];
      const start = Math.min(offset, Math.floor(Math.max(0, entries.length - 1) / pageSize) * pageSize);
      const end = entries.length - start;
      return {
        date, dates, unavailable: daily.unavailable, legacyUnavailable: legacy.unavailable,
        entries: entries.slice(Math.max(0, end - pageSize), end).reverse().map((entry) => ({
          ...entry,
          description: entry.description ?? describeAction(entry),
          localTime: formatSingaporeTime(Date.parse(entry.timestamp)),
        })),
        newer: start > 0 ? Math.max(0, start - pageSize) : null,
        older: start + pageSize < entries.length ? start + pageSize : null,
      };
    },
  };
}
