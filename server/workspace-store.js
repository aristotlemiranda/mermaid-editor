import {
  closeSync,
  fsyncSync,
  linkSync,
  lstatSync,
  mkdirSync,
  openSync,
  readFileSync,
  readdirSync,
  renameSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { createHash, randomUUID } from "node:crypto";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const defaultDataDir = fileURLToPath(new URL("../data", import.meta.url));
const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const maxCodeLength = 50000;

export class WorkspaceError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

function invalid(code, message) {
  throw new WorkspaceError(400, code, message);
}

function validateObject(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    invalid("INVALID_BODY", "A JSON object is required.");
  }
}

function validateCode(code) {
  if (typeof code !== "string" || code.length > maxCodeLength) {
    invalid(
      "INVALID_CODE",
      "Diagram code must contain at most 50,000 characters.",
    );
  }
  return code;
}

function normalizeTitle(title) {
  if (title !== undefined && typeof title !== "string") {
    invalid("INVALID_TITLE", "The title must be text.");
  }
  if ((title?.length ?? 0) > 80) {
    invalid("INVALID_TITLE", "The title must contain at most 80 characters.");
  }
  return title?.trim() || "Untitled diagram";
}

function normalizeName(value) {
  if (typeof value !== "string") invalid("INVALID_NAME", "Enter a file name.");
  let name = value.trim();
  if (!name || /[<>:"/\\|?*\u0000-\u001f\u007f]/.test(name)) {
    invalid(
      "INVALID_NAME",
      "Use a file name without paths or reserved characters.",
    );
  }
  if (!/\.mmd$/i.test(name)) name += ".mmd";
  const base = name.slice(0, -4);
  if (
    !base.trim() ||
    base === "." ||
    base === ".." ||
    Buffer.byteLength(name) > 255
  ) {
    invalid("INVALID_NAME", "Enter a valid file name of at most 255 bytes.");
  }
  return name;
}

function normalizeId(value) {
  if (typeof value !== "string" || !uuidPattern.test(value)) {
    invalid("INVALID_ID", "The draft ID is invalid.");
  }
  return value.toLowerCase();
}

function nameKey(name) {
  return name.normalize("NFC").toLowerCase();
}

function hash(code) {
  return createHash("sha256").update(code, "utf8").digest("hex");
}

function fileStat(path, maxBytes = Infinity) {
  let stat;
  try {
    stat = lstatSync(path);
  } catch (error) {
    if (error.code === "ENOENT")
      throw new WorkspaceError(404, "NOT_FOUND", "The file was not found.");
    throw error;
  }
  if (!stat.isFile())
    invalid("INVALID_FILE", "Only regular diagram files can be opened.");
  if (stat.size > maxBytes)
    invalid("INVALID_FILE", "The file is too large to open.");
  return stat;
}

function readText(path, maxBytes) {
  const stat = fileStat(path, maxBytes);
  return { text: readFileSync(path, "utf8"), stat };
}

function listPage(items, limit, offset = 0) {
  if (
    (limit !== undefined &&
      (!Number.isInteger(limit) || limit < 1 || limit > 100)) ||
    !Number.isSafeInteger(offset) ||
    offset < 0
  ) {
    invalid(
      "INVALID_PAGINATION",
      "Page sizes must be between 1 and 100, with a non-negative offset.",
    );
  }
  const size = limit ?? Math.max(1, items.length);
  const start = Math.min(
    offset,
    Math.floor(Math.max(0, items.length - 1) / size) * size,
  );
  return {
    items: items.slice(start, start + size),
    page: { offset: start, limit: size, total: items.length },
  };
}

function listQuery(value = "") {
  if (typeof value !== "string" || value.length > 100)
    invalid(
      "INVALID_QUERY",
      "Search text must contain at most 100 characters.",
    );
  return value.trim().toLowerCase();
}

export function atomicWrite(path, content, { replace = true } = {}) {
  const temporary = join(dirname(path), `.workspace-${randomUUID()}.tmp`);
  let descriptor;
  try {
    descriptor = openSync(temporary, "wx", 0o600);
    writeFileSync(descriptor, content, "utf8");
    fsyncSync(descriptor);
    closeSync(descriptor);
    descriptor = undefined;
    if (replace) renameSync(temporary, path);
    else linkSync(temporary, path);
  } finally {
    if (descriptor !== undefined) closeSync(descriptor);
    try {
      rmSync(temporary, { force: true });
    } catch {
      /* A failed cleanup must preserve the original error. */
    }
  }
}

function guarded(operation) {
  try {
    return operation();
  } catch (error) {
    if (error instanceof WorkspaceError) throw error;
    throw new WorkspaceError(
      500,
      "IO_ERROR",
      "The workspace could not read or write a file. Your draft has been kept when possible.",
    );
  }
}

export function createWorkspaceStore({
  dataDir = process.env.MERMAID_DATA_DIR || defaultDataDir,
} = {}) {
  const storagePath = resolve(dataDir);
  const draftsPath = join(storagePath, "drafts");
  const savedPath = join(storagePath, "saved");
  guarded(() => {
    mkdirSync(storagePath, { recursive: true, mode: 0o700 });
    for (const folder of [draftsPath, savedPath]) {
      mkdirSync(folder, { recursive: true, mode: 0o700 });
      if (!lstatSync(folder).isDirectory())
        invalid("INVALID_FILE", "Workspace folders must be real directories.");
    }
  });

  function draftFiles(id) {
    return {
      codePath: join(draftsPath, `${id}.mmd`),
      metadataPath: join(draftsPath, `${id}.json`),
    };
  }

  function draftMetadata(draft) {
    const { title, sourceName, sourceHash, updatedAt } = draft;
    return { title, sourceName, sourceHash, updatedAt };
  }

  function writeDraft(draft) {
    const { codePath, metadataPath } = draftFiles(draft.id);
    atomicWrite(codePath, draft.code);
    atomicWrite(
      metadataPath,
      JSON.stringify(draftMetadata(draft), null, 2) + "\n",
    );
    return draft;
  }

  function getDraftMetadata(value) {
    const id = normalizeId(value);
    const { metadataPath } = draftFiles(id);
    const metadata = JSON.parse(readText(metadataPath, 16384).text);
    validateObject(metadata);
    const title = normalizeTitle(metadata.title);
    const sourceName =
      metadata.sourceName === null ? null : normalizeName(metadata.sourceName);
    const sourceHash = metadata.sourceHash;
    if (
      (sourceName === null && sourceHash !== null) ||
      (sourceName !== null && !/^[a-f0-9]{64}$/.test(sourceHash)) ||
      !Number.isFinite(Date.parse(metadata.updatedAt))
    ) {
      throw new Error("Invalid draft metadata");
    }
    return {
      id,
      title,
      sourceName,
      sourceHash,
      updatedAt: metadata.updatedAt,
    };
  }

  function getDraft(value) {
    const metadata = getDraftMetadata(value);
    const { codePath } = draftFiles(metadata.id);
    return {
      ...metadata,
      code: validateCode(readText(codePath, maxCodeLength * 4).text),
    };
  }

  function getSavedSummary(value) {
    const name = normalizeName(value);
    const stat = fileStat(join(savedPath, name));
    return {
      name,
      title: name.slice(0, -4),
      updatedAt: stat.mtime.toISOString(),
    };
  }

  function getSaved(value) {
    const name = normalizeName(value);
    const { text, stat } = readText(join(savedPath, name), maxCodeLength * 4);
    const code = validateCode(text);
    return {
      name,
      title: name.slice(0, -4),
      code,
      hash: hash(code),
      updatedAt: stat.mtime.toISOString(),
    };
  }

  function allDrafts() {
    return readdirSync(draftsPath, { withFileTypes: true })
      .filter(
        (entry) =>
          entry.isFile() &&
          entry.name.endsWith(".json") &&
          uuidPattern.test(entry.name.slice(0, -5)),
      )
      .map((entry) => getDraftMetadata(entry.name.slice(0, -5)));
  }

  function createDraft(input) {
    validateObject(input);
    return writeDraft({
      id: randomUUID(),
      title: normalizeTitle(input.title),
      code: validateCode(input.code),
      sourceName: null,
      sourceHash: null,
      updatedAt: new Date().toISOString(),
    });
  }

  function removeDraft(id) {
    const { codePath, metadataPath } = draftFiles(id);
    const moved = [];
    try {
      for (const path of [codePath, metadataPath]) {
        const temporary = join(draftsPath, `.workspace-${randomUUID()}.tmp`);
        renameSync(path, temporary);
        moved.push({ path, temporary });
      }
    } catch (error) {
      for (const { path, temporary } of moved.reverse())
        renameSync(temporary, path);
      throw error;
    }
    // Both draft names disappear together from the workspace; cleanup leftovers are never listed.
    for (const { temporary } of moved) {
      try {
        rmSync(temporary);
      } catch {
        /* The removed draft is already out of the workspace listing. */
      }
    }
  }

  function saveDraft(id, options = {}, record) {
    validateObject(options);
    if (options.saveAs !== undefined && typeof options.saveAs !== "boolean")
      invalid("INVALID_SAVE_OPTIONS", "Save As must be a boolean.");
    const draft = getDraft(id);
    const overwrite = draft.sourceName !== null && options.saveAs !== true;
    const name = overwrite ? draft.sourceName : normalizeName(options.name);
    if (overwrite) {
      let current;
      try {
        current = getSaved(name);
      } catch (error) {
        if (error.status !== 404 && error.code !== "INVALID_FILE") throw error;
        throw new WorkspaceError(
          409,
          "SOURCE_CONFLICT",
          "The original file changed or was removed. Use Save As to keep your changes.",
        );
      }
      if (current.hash !== draft.sourceHash)
        throw new WorkspaceError(
          409,
          "SOURCE_CONFLICT",
          "The original file changed. Use Save As to keep your changes.",
        );
    } else if (
      readdirSync(savedPath).some(
        (existing) => nameKey(existing) === nameKey(name),
      )
    ) {
      throw new WorkspaceError(
        409,
        "NAME_COLLISION",
        "That file name already exists. Choose a different name.",
      );
    }
    atomicWrite(join(savedPath, name), draft.code);
    const saved = getSaved(name);
    removeDraft(draft.id);
    if (!overwrite || saved.hash !== draft.sourceHash)
      record?.(overwrite ? "file_updated" : "file_created", { draftId: draft.id, fileName: saved.name });
    return saved;
  }

  const operations = {
    workspace(options = {}) {
      validateObject(options);
      const draftQuery = listQuery(options.draftQuery);
      const savedQuery = listQuery(options.savedQuery);
      const allDraftSummaries = allDrafts().map(
        ({ sourceHash, ...summary }) => summary,
      );
      const savedNames = readdirSync(savedPath, { withFileTypes: true })
        .filter((entry) => entry.isFile() && /\.mmd$/i.test(entry.name))
        .map((entry) => entry.name);
      const matchingDrafts = allDraftSummaries
        .filter((draft) =>
          `${draft.title} ${draft.sourceName || ""}`
            .toLowerCase()
            .includes(draftQuery),
        )
        .sort(
          (a, b) =>
            b.updatedAt.localeCompare(a.updatedAt) ||
            a.title.localeCompare(b.title) ||
            a.id.localeCompare(b.id),
        );
      const matchingSaved = savedNames
        .filter((name) => name.toLowerCase().includes(savedQuery))
        .sort((a, b) => a.localeCompare(b));
      const drafts = listPage(
        matchingDrafts,
        options.draftLimit,
        options.draftOffset,
      );
      const saved = listPage(
        matchingSaved,
        options.savedLimit,
        options.savedOffset,
      );
      return {
        storagePath,
        drafts: drafts.items,
        saved: saved.items.map(getSavedSummary),
        draftCount: allDraftSummaries.length,
        savedCount: savedNames.length,
        draftPage: drafts.page,
        savedPage: saved.page,
      };
    },
    createDraft,
    getDraft,
    deleteDraft(value, record) {
      const { id, sourceName } = getDraftMetadata(value);
      fileStat(draftFiles(id).codePath);
      removeDraft(id);
      record?.("draft_deleted", { draftId: id, fileName: sourceName ?? undefined });
    },
    updateDraft(id, input, record) {
      validateObject(input);
      const draft = getDraft(id);
      const updated = writeDraft({
        ...draft,
        code: validateCode(input.code),
        title: normalizeTitle(input.title),
        updatedAt: new Date().toISOString(),
      });
      if (updated.code !== draft.code || updated.title !== draft.title)
        record?.("draft_updated", { draftId: updated.id, fileName: updated.sourceName ?? undefined });
      return updated;
    },
    getSaved,
    deleteSaved(value, record) {
      const { name } = getSavedSummary(value);
      rmSync(join(savedPath, name));
      record?.("file_deleted", { fileName: name });
    },
    openSaved(name, record) {
      const saved = getSaved(name);
      const existing = allDrafts().find(
        (draft) =>
          draft.sourceName !== null &&
          nameKey(draft.sourceName) === nameKey(saved.name),
      );
      if (existing) return getDraft(existing.id);
      const draft = writeDraft({
        id: randomUUID(),
        title: saved.title.slice(0, 80),
        code: saved.code,
        sourceName: saved.name,
        sourceHash: saved.hash,
        updatedAt: new Date().toISOString(),
      });
      record?.("draft_created", { draftId: draft.id, fileName: saved.name });
      return draft;
    },
    saveDraft,
  };
  return Object.fromEntries(
    Object.entries(operations).map(([name, operation]) => [
      name,
      (...args) => guarded(() => operation(...args)),
    ]),
  );
}
