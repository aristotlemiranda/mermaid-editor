import assert from "node:assert/strict";
import {
  mkdtempSync,
  readFileSync,
  readdirSync,
  renameSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { createWorkspaceStore } from "../server/workspace-store.js";

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), "mermaid-workspace-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const dataDir = join(root, "data");
  return { root, dataDir, store: createWorkspaceStore({ dataDir }) };
}

function failsWith(status, code) {
  return (error) => error.status === status && error.code === code;
}

test("new drafts persist code and metadata without touching saved files", (t) => {
  const { dataDir, store } = fixture(t);
  const draft = store.createDraft({ code: "flowchart LR\n A --> B" });
  assert.match(draft.id, /^[0-9a-f-]{36}$/);
  assert.equal(draft.title, "Untitled diagram");
  assert.equal(draft.sourceName, null);
  assert.equal(draft.sourceHash, null);
  assert.equal(
    readFileSync(join(dataDir, "drafts", `${draft.id}.mmd`), "utf8"),
    draft.code,
  );
  const metadata = JSON.parse(
    readFileSync(join(dataDir, "drafts", `${draft.id}.json`), "utf8"),
  );
  assert.equal(metadata.title, "Untitled diagram");
  assert.equal("code" in metadata, false);
  assert.deepEqual(store.getDraft(draft.id), draft);
  assert.deepEqual(store.workspace().saved, []);
  assert.deepEqual(store.workspace().drafts, [
    {
      id: draft.id,
      title: draft.title,
      sourceName: null,
      updatedAt: draft.updatedAt,
    },
  ]);
  assert.equal(store.workspace().storagePath, dataDir);
});

test("saving a new draft normalizes its name and removes both draft files", (t) => {
  const { dataDir, store } = fixture(t);
  const draft = store.createDraft({
    code: "sequenceDiagram\n A->>B: Hello",
    title: "Working copy",
  });
  const saved = store.saveDraft(draft.id, { name: "  Meeting  " });
  assert.equal(saved.name, "Meeting.mmd");
  assert.equal(saved.title, "Meeting");
  assert.equal(saved.code, draft.code);
  assert.match(saved.hash, /^[a-f0-9]{64}$/);
  assert.equal(
    readFileSync(join(dataDir, "saved", "Meeting.mmd"), "utf8"),
    draft.code,
  );
  assert.deepEqual(readdirSync(join(dataDir, "drafts")), []);
  assert.deepEqual(store.workspace().saved, [
    { name: saved.name, title: saved.title, updatedAt: saved.updatedAt },
  ]);
  assert.throws(() => store.getDraft(draft.id), failsWith(404, "NOT_FOUND"));
});

test("opening a saved file copies it once and reuses edited drafts after restart", (t) => {
  const { dataDir, store } = fixture(t);
  writeFileSync(
    join(dataDir, "saved", "Original.mmd"),
    "flowchart LR\n A --> B",
  );
  const original = store.getSaved("Original.mmd");
  const events = [];
  const record = (action, details) => events.push({ action, ...details });
  const draft = store.openSaved(original.name, record);
  assert.equal(draft.code, original.code);
  assert.equal(draft.sourceName, original.name);
  assert.equal(draft.sourceHash, original.hash);
  store.updateDraft(draft.id, {
    code: "flowchart LR\n A --> C",
    title: "Unsaved changes",
  });
  const reopened = createWorkspaceStore({ dataDir }).openSaved(original.name, record);
  assert.equal(reopened.id, draft.id);
  assert.equal(reopened.title, "Unsaved changes");
  assert.match(reopened.code, /A --> C/);
  assert.equal(store.getSaved(original.name).code, original.code);
  assert.deepEqual(events, [{ action: "draft_created", draftId: draft.id, fileName: original.name }]);
});

test("Save overwrites its origin and the next open creates a fresh draft", (t) => {
  const { dataDir, store } = fixture(t);
  writeFileSync(join(dataDir, "saved", "Original.mmd"), "old code");
  const draft = store.openSaved("Original.mmd");
  store.updateDraft(draft.id, { code: "new code", title: "Edited" });
  const saved = store.saveDraft(draft.id);
  assert.equal(saved.name, "Original.mmd");
  assert.equal(store.getSaved(saved.name).code, "new code");
  assert.equal(store.workspace().drafts.length, 0);
  assert.notEqual(store.openSaved(saved.name).id, draft.id);
});

test("Save As preserves the origin and rejects case-insensitive collisions", (t) => {
  const { dataDir, store } = fixture(t);
  writeFileSync(join(dataDir, "saved", "Original.mmd"), "old code");
  const draft = store.openSaved("Original.mmd");
  store.updateDraft(draft.id, { code: "new code", title: "Edited" });
  assert.throws(
    () => store.saveDraft(draft.id, { saveAs: true, name: "ORIGINAL" }),
    failsWith(409, "NAME_COLLISION"),
  );
  assert.equal(store.getDraft(draft.id).code, "new code");
  const saved = store.saveDraft(draft.id, { saveAs: true, name: "New copy" });
  assert.equal(saved.name, "New copy.mmd");
  assert.equal(store.getSaved("Original.mmd").code, "old code");
  assert.equal(store.getSaved("New copy.mmd").code, "new code");
});

test("external edits and deletion block overwrites while preserving drafts", (t) => {
  const { dataDir, store } = fixture(t);
  const path = join(dataDir, "saved", "Original.mmd");
  writeFileSync(path, "old code");
  const draft = store.openSaved("Original.mmd");
  store.updateDraft(draft.id, { code: "draft code" });
  writeFileSync(path, "external code");
  assert.throws(
    () => store.saveDraft(draft.id),
    failsWith(409, "SOURCE_CONFLICT"),
  );
  assert.equal(readFileSync(path, "utf8"), "external code");
  assert.equal(store.getDraft(draft.id).code, "draft code");
  rmSync(path);
  assert.throws(
    () => store.saveDraft(draft.id),
    failsWith(409, "SOURCE_CONFLICT"),
  );
  assert.equal(store.getDraft(draft.id).code, "draft code");
  assert.equal(
    store.saveDraft(draft.id, { saveAs: true, name: "Recovered" }).code,
    "draft code",
  );
});

test("an I/O failure saving a file retains the draft on disk", (t) => {
  const { dataDir, store } = fixture(t);
  const draft = store.createDraft({
    code: "retain this code",
    title: "Retained",
  });
  renameSync(join(dataDir, "saved"), join(dataDir, "saved-backup"));
  writeFileSync(join(dataDir, "saved"), "directory is unavailable");
  assert.throws(
    () => store.saveDraft(draft.id, { name: "Failure" }),
    failsWith(500, "IO_ERROR"),
  );
  assert.equal(store.getDraft(draft.id).code, "retain this code");
  assert.equal(
    JSON.parse(
      readFileSync(join(dataDir, "drafts", `${draft.id}.json`), "utf8"),
    ).title,
    "Retained",
  );
});

test("validation rejects traversal, invalid IDs, oversized code and titles", (t) => {
  const { store } = fixture(t);
  const draft = store.createDraft({ code: "valid" });
  for (const name of [
    "../outside",
    "nested/file",
    "nested\\file",
    "",
    ".mmd",
    "bad\u0000file",
  ]) {
    assert.throws(
      () => store.saveDraft(draft.id, { name }),
      failsWith(400, "INVALID_NAME"),
    );
  }
  for (const id of ["../outside", "not-a-uuid", "a.mmd"]) {
    assert.throws(() => store.getDraft(id), failsWith(400, "INVALID_ID"));
  }
  assert.throws(
    () => store.createDraft({ code: "x".repeat(50001) }),
    failsWith(400, "INVALID_CODE"),
  );
  assert.throws(
    () => store.updateDraft(draft.id, { code: "valid", title: "x".repeat(81) }),
    failsWith(400, "INVALID_TITLE"),
  );
  assert.throws(
    () => store.createDraft({ code: 7 }),
    failsWith(400, "INVALID_CODE"),
  );
  assert.throws(
    () => store.saveDraft(draft.id),
    failsWith(400, "INVALID_NAME"),
  );
  assert.throws(
    () => store.saveDraft(draft.id, { name: "valid", saveAs: "yes" }),
    failsWith(400, "INVALID_SAVE_OPTIONS"),
  );
  assert.equal(store.getDraft(draft.id).code, "valid");
});

test("saved-file reads reject symbolic links outside the workspace", (t) => {
  const { root, dataDir, store } = fixture(t);
  writeFileSync(join(root, "private.mmd"), "private content");
  symlinkSync(join(root, "private.mmd"), join(dataDir, "saved", "Link.mmd"));
  assert.throws(
    () => store.getSaved("Link.mmd"),
    failsWith(400, "INVALID_FILE"),
  );
  assert.deepEqual(store.workspace().saved, []);
});

test("workspace pages and searches saved metadata without reading diagram source", (t) => {
  const { dataDir, store } = fixture(t);
  for (let index = 0; index < 60; index++)
    writeFileSync(
      join(dataDir, "saved", `Item-${String(index).padStart(3, "0")}.mmd`),
      "flowchart LR\n A --> B",
    );
  writeFileSync(join(dataDir, "saved", "Oversize.mmd"), "x".repeat(220_000));
  const page = store.workspace({
    savedLimit: 25,
    savedOffset: 25,
    savedQuery: "item-",
  });
  assert.equal(page.saved.length, 25);
  assert.equal(page.saved[0].name, "Item-025.mmd");
  assert.equal(page.saved.at(-1).name, "Item-049.mmd");
  assert.equal(page.savedCount, 61);
  assert.deepEqual(page.savedPage, { offset: 25, limit: 25, total: 60 });
  const oversized = store.workspace({ savedLimit: 25, savedQuery: "oversize" });
  assert.equal(oversized.saved[0].name, "Oversize.mmd");
  assert.throws(
    () => store.getSaved("Oversize.mmd"),
    failsWith(400, "INVALID_FILE"),
  );
});

test("draft metadata search paginates and clamps a page after filtering", (t) => {
  const { store } = fixture(t);
  for (let index = 0; index < 40; index++)
    store.createDraft({
      title: `Draft ${String(index).padStart(2, "0")}`,
      code: "flowchart LR\n A --> B",
    });
  const page = store.workspace({
    draftLimit: 4,
    draftOffset: 100,
    draftQuery: "Draft 2",
  });
  assert.equal(page.drafts.length, 2);
  assert.equal(page.draftCount, 40);
  assert.deepEqual(page.draftPage, { offset: 8, limit: 4, total: 10 });
  assert.ok(page.drafts.every((draft) => draft.title.startsWith("Draft 2")));
  assert.throws(
    () => store.workspace({ savedLimit: 101 }),
    failsWith(400, "INVALID_PAGINATION"),
  );
  assert.throws(
    () => store.workspace({ draftOffset: -1 }),
    failsWith(400, "INVALID_PAGINATION"),
  );
});
