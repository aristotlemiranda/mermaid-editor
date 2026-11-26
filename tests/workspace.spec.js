import { test, expect } from "./service-fixture.js";
import { randomUUID } from "node:crypto";
import { existsSync, readFileSync, realpathSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, isAbsolute, join, relative, sep } from "node:path";
import { TOTP } from "otpauth";

async function workspaceState(request) {
  const response = await request.get("/api/workspace");
  expect(response.ok(), "The local workspace API must be available").toBe(true);
  expect(response.headers()["content-type"]).toContain("application/json");
  const workspace = await response.json();
  expect(workspace.storagePath).toContain("mermaid-workspace-tests-");
  expect(basename(workspace.storagePath)).toMatch(/^mermaid-workspace-tests-/);

  const storagePath = realpathSync(workspace.storagePath);
  const fromTemporaryDirectory = relative(realpathSync(tmpdir()), storagePath);
  expect(
    fromTemporaryDirectory !== "" &&
      fromTemporaryDirectory !== ".." &&
      !fromTemporaryDirectory.startsWith(`..${sep}`) &&
      !isAbsolute(fromTemporaryDirectory),
    "Browser tests must only inspect workspace files under the OS temporary directory",
  ).toBe(true);
  return { ...workspace, storagePath };
}

function draftPaths(storagePath, id) {
  expect(id).toMatch(
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
  );
  return {
    source: join(storagePath, "drafts", `${id}.mmd`),
    metadata: join(storagePath, "drafts", `${id}.json`),
  };
}

function expectPhysicalDraft(storagePath, draft, code) {
  const files = draftPaths(storagePath, draft.id);
  expect(readFileSync(files.source, "utf8")).toBe(code);
  expect(JSON.parse(readFileSync(files.metadata, "utf8"))).toMatchObject({
    title: draft.title,
  });
}

function expectDraftRemoved(storagePath, id) {
  const files = draftPaths(storagePath, id);
  expect(existsSync(files.source), "Draft source must be removed").toBe(
    false,
  );
  expect(
    existsSync(files.metadata),
    "Draft metadata must be removed",
  ).toBe(false);
}

async function waitForDraft(request, { title, code, sourceName = null }) {
  let draft;
  await expect
    .poll(
      async () => {
        const workspace = await workspaceState(request);
        const summary = workspace.drafts.find(
          (entry) => entry.title === title && entry.sourceName === sourceName,
        );
        if (!summary) return undefined;
        const response = await request.get(`/api/drafts/${summary.id}`);
        expect(response.ok()).toBe(true);
        draft = await response.json();
        return draft.code;
      },
      { message: "The latest editor contents must become a physical draft" },
    )
    .toBe(code);
  return draft;
}

async function seedSaved(request, { name, title, code }) {
  const draftResponse = await request.post("/api/drafts", {
    data: { title, code },
  });
  expect(draftResponse.ok()).toBe(true);
  const draft = await draftResponse.json();
  const saveResponse = await request.post(`/api/drafts/${draft.id}/save`, {
    data: { name },
  });
  expect(saveResponse.ok()).toBe(true);
  const saved = await saveResponse.json();
  expect(saved.name).toBe(`${name}.mmd`);
  expect(saved.code).toBe(code);
  return saved;
}

function waitForPost(page, pathname) {
  return page.waitForResponse(
    (response) =>
      response.request().method() === "POST" &&
      new URL(response.url()).pathname === pathname,
  );
}

test("a regular user can cancel or confirm deletion of an open draft", async ({
  page,
  request,
}) => {
  const { storagePath } = await workspaceState(request);
  const unique = randomUUID();
  const name = `delete-${unique}`;
  const code = "flowchart LR\n A[Saved source] --> B[Protected]";
  const saved = await seedSaved(request, { name, title: name, code });
  const username = `delete-${unique.slice(0, 8)}`;
  const account = await request.post("/api/admin/users", { data: { username } });
  expect(account.status()).toBe(201);
  const { secret } = await account.json();
  const login = await page.request.post("/api/auth/login", {
    data: { username, otp: new TOTP({ secret }).generate() },
  });
  expect(login.ok()).toBe(true);
  await page.goto("/");
  const draft = await openSaved(page, saved);
  const buttonName = `Delete draft ${draft.title}`;
  const sidebarDelete = page.locator("#draft-list").getByRole("button", { name: buttonName });
  page.once("dialog", (dialog) => dialog.dismiss());
  await sidebarDelete.click();
  await expect(sidebarDelete).toBeVisible();
  expectPhysicalDraft(storagePath, draft, code);

  await page.getByRole("button", { name: "Show more drafts", exact: true }).click();
  const browser = page.getByRole("dialog", { name: "Browse files" });
  await browser.getByRole("tab", { name: "Saved", exact: true }).click();
  await expect(browser.getByRole("button", { name: /^Delete (draft|saved file) / })).toHaveCount(0);
  await browser.getByRole("tab", { name: "Drafts", exact: true }).click();
  await browser.getByRole("searchbox", { name: "Search drafts" }).fill(name);
  const deleteButton = browser.getByRole("button", { name: buttonName });
  page.once("dialog", (dialog) => dialog.accept());
  await deleteButton.click();
  await expect(browser.locator("#draft-browse-list")).toHaveText("No matching drafts.");
  await expect(sidebarDelete).toHaveCount(0);
  expectDraftRemoved(storagePath, draft.id);
  expect(readFileSync(join(storagePath, "saved", saved.name), "utf8")).toBe(code);
  await browser.getByRole("button", { name: "Close file browser" }).click();
  await expect(page.locator("#diagram-title")).toHaveValue("Untitled diagram");
  await expect(page.locator(".cm-content")).toHaveText("");
  await page.reload();
  await expect(page.locator("#file-status")).toHaveText("Local folders ready");
  await expect(sidebarDelete).toHaveCount(0);
});

test("the administrator can move users between lists and save group permissions", async ({
  page,
  request,
}) => {
  const unique = randomUUID().slice(0, 8);
  const username = `group-${unique}`;
  const account = await request.post("/api/admin/users", { data: { username } });
  expect(account.status()).toBe(201);
  const { secret } = await account.json();
  const name = `group-${unique}`;
  const saved = await seedSaved(request, { name, title: name, code: "graph LR\n A --> B" });

  await page.goto("/admin");
  const groups = page.getByRole("region", { name: "User groups" });
  await groups.getByRole("button", { name: "New group" }).click();
  await groups.getByRole("textbox", { name: "Group name" }).fill(`File managers ${unique}`);
  await groups.getByRole("checkbox", { name: "Delete saved files" }).check();
  await groups.getByRole("checkbox", { name: "View audit logs" }).check();
  const available = groups.getByRole("region", { name: "Available users" });
  const members = groups.getByRole("region", { name: "Group members" });
  const leftUser = available.getByRole("button", { name: username, exact: true });
  const rightUser = members.getByRole("button", { name: username, exact: true });
  const moveRight = groups.getByRole("button", { name: "Add selected users to group" });
  const moveLeft = groups.getByRole("button", { name: "Remove selected users from group" });
  await expect(leftUser).toBeVisible();
  const availableBox = await available.boundingBox();
  const membersBox = await members.boundingBox();
  const arrowBox = await moveRight.boundingBox();
  expect(availableBox.x + availableBox.width).toBeLessThanOrEqual(arrowBox.x);
  expect(arrowBox.x + arrowBox.width).toBeLessThanOrEqual(membersBox.x);
  await expect(moveRight).toBeDisabled();
  await expect(moveLeft).toBeDisabled();
  await leftUser.press("Space");
  await expect(leftUser).toHaveAttribute("aria-pressed", "true");
  await moveRight.press("Enter");
  await expect(rightUser).toBeVisible();
  await expect(leftUser).toHaveCount(0);
  await rightUser.dragTo(available.getByRole("heading"));
  await expect(leftUser).toBeVisible();
  await expect(rightUser).toHaveCount(0);
  await leftUser.dragTo(members.getByRole("heading"));
  await expect(rightUser).toBeVisible();

  await page.setViewportSize({ width: 390, height: 844 });
  const narrowAvailable = await available.boundingBox();
  const narrowMembers = await members.boundingBox();
  expect(narrowAvailable.y + narrowAvailable.height).toBeLessThanOrEqual(narrowMembers.y);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await page.setViewportSize({ width: 1440, height: 1000 });

  const otherUser = `other-${unique}`;
  await page.getByRole("textbox", { name: "New username" }).fill(otherUser);
  await page.getByRole("button", { name: "Create user" }).click();
  await page.getByRole("button", { name: "Close setup" }).click();
  const leftOtherUser = available.getByRole("button", { name: otherUser, exact: true });
  const rightOtherUser = members.getByRole("button", { name: otherUser, exact: true });
  await expect(leftOtherUser).toBeVisible();
  await expect(groups.getByRole("checkbox", { name: "Delete saved files" })).toBeChecked();
  await rightUser.click();
  await moveLeft.click();
  await leftUser.click();
  await leftOtherUser.click();
  await moveRight.click();
  await expect(rightUser).toBeVisible();
  await expect(rightOtherUser).toBeVisible();
  await rightOtherUser.click();
  await moveLeft.click();
  await expect(leftOtherUser).toBeVisible();
  await groups.getByRole("textbox", { name: "Group name" }).fill("Default access");
  await groups.getByRole("button", { name: "Save group" }).click();
  const errorToast = groups.getByRole("alert");
  await expect(errorToast).toHaveText("That group name is already in use.");
  expect((await errorToast.boundingBox()).y).toBeLessThan(48);
  await groups.getByRole("textbox", { name: "Group name" }).fill(`File managers ${unique}`);
  await groups.getByRole("button", { name: "Save group" }).click();
  const savedToast = groups.getByText("Group saved.", { exact: true });
  await expect(savedToast).toBeVisible();
  expect((await savedToast.boundingBox()).y).toBeLessThan(48);
  await expect(errorToast).toBeHidden();
  await page.reload();
  await groups.getByRole("combobox", { name: "Group", exact: true }).selectOption({ label: `File managers ${unique}` });
  await expect(rightUser).toBeVisible();
  await expect(leftOtherUser).toBeVisible();

  const login = await page.request.post("/api/auth/login", {
    data: { username, otp: new TOTP({ secret }).generate() },
  });
  expect(login.ok()).toBe(true);
  await page.goto("/");
  await page.getByRole("link", { name: "Audit logs" }).click();
  await expect(page.getByRole("heading", { name: "Audit logs" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Admin Console" })).toHaveCount(0);
  await page.getByRole("link", { name: "Open Editor" }).click();
  await page.getByRole("button", { name: "Show more saved files", exact: true }).click();
  const browser = page.getByRole("dialog", { name: "Browse files" });
  await browser.getByRole("searchbox", { name: "Search saved files" }).fill(name);
  page.once("dialog", (dialog) => dialog.accept());
  await browser.getByRole("button", { name: `Delete saved file ${saved.name}` }).click();
  await expect(browser.locator("#saved-browse-list")).toHaveText("No matching saved files.");
  expect((await page.request.get(`/api/saved/${saved.name}`)).status()).toBe(404);
});

test("edits can still be saved after the open draft is deleted in another session", async ({
  page,
  request,
}) => {
  const title = `Recover ${randomUUID()}`;
  const original = "graph LR\n A --> B";
  const edited = "graph LR\n Latest --> Changes";
  await page.goto("/");
  await page.locator("#file-new").click();
  await page.locator("#diagram-title").fill(title);
  await page.locator(".cm-content").fill(original);
  const draft = await waitForDraft(request, { title, code: original });
  expect((await request.delete(`/api/drafts/${draft.id}`)).ok()).toBe(true);
  await page.locator(".cm-content").fill(edited);
  const recovered = await waitForDraft(request, { title, code: edited });
  expect(recovered.id).not.toBe(draft.id);
});

test("opening another diagram does not undo into the previous file", async ({
  page,
  request,
}, testInfo) => {
  await workspaceState(request);
  const unique = `${testInfo.project.name}-${randomUUID()}`;
  const first = await seedSaved(request, {
    name: `history-a-${unique}`,
    title: "First",
    code: "flowchart LR\n A[First] --> B[Diagram]",
  });
  const second = await seedSaved(request, {
    name: `history-b-${unique}`,
    title: "Second",
    code: "flowchart LR\n A[Second] --> B[Diagram]",
  });
  await page.goto("/");
  await openSaved(page, first);
  const edited = "flowchart LR\n A[Edited first] --> B[Diagram]";
  await page.locator(".cm-content").fill(edited);
  await waitForDraft(request, {
    title: first.title,
    sourceName: first.name,
    code: edited,
  });
  await openSaved(page, second);
  await expect(page.locator("#diagram-title")).toBeEditable();
  await page.locator(".cm-content").focus();
  await page.keyboard.press("ControlOrMeta+z");
  await expect(page.locator(".cm-content")).toHaveText(second.code, {
    useInnerText: true,
  });
});

test("saving a working diagram preserves undo for its edits", async ({
  page,
  request,
}, testInfo) => {
  await workspaceState(request);
  const name = `save-history-${testInfo.project.name}-${randomUUID()}`;
  const original = "flowchart LR\n A[Before edit] --> B[Diagram]";
  const saved = await seedSaved(request, { name, title: name, code: original });
  await page.goto("/");
  const draft = await openSaved(page, saved);
  const edited = "flowchart LR\n A[After edit] --> B[Diagram]";
  await page.locator(".cm-content").fill(edited);
  await waitForDraft(request, {
    title: saved.title,
    sourceName: saved.name,
    code: edited,
  });
  const response = waitForPost(page, `/api/drafts/${draft.id}/save`);
  await page.locator("#file-save").click();
  expect((await response).ok()).toBe(true);
  await expect(page.locator("#diagram-title")).toBeEditable();
  await page.locator(".cm-content").focus();
  await page.keyboard.press("ControlOrMeta+z");
  await expect(page.locator(".cm-content")).toHaveText(original, {
    useInnerText: true,
  });
});

async function openSaved(page, saved) {
  await page
    .getByRole("button", { name: "Show more saved files", exact: true })
    .click();
  await page
    .getByRole("searchbox", { name: "Search saved files", exact: true })
    .fill(saved.name);
  const responsePromise = waitForPost(
    page,
    `/api/saved/${encodeURIComponent(saved.name)}/open`,
  );
  await page
    .locator("#saved-browse-list .file-entry")
    .filter({ hasText: saved.title })
    .click();
  const response = await responsePromise;
  expect(response.ok()).toBe(true);
  const draft = await response.json();
  expect(draft.sourceName).toBe(saved.name);
  expect(draft.code).toBe(saved.code);
  await expect(page.locator(".cm-content")).toHaveText(saved.code, {
    useInnerText: true,
  });
  return draft;
}

async function confirmSaveName(page, draftId, name) {
  await expect(page.locator("#file-save-dialog")).toBeVisible();
  await page.locator("#save-file-name").fill(name);
  const responsePromise = waitForPost(page, `/api/drafts/${draftId}/save`);
  await page.locator("#save-file-confirm").click();
  return responsePromise;
}

test("editing a new diagram creates a physical draft and Save names and removes it", async ({
  page,
  request,
}, testInfo) => {
  const workspace = await workspaceState(request);
  const name = `new-${testInfo.project.name}-${randomUUID()}`;
  const title = `New ${name}`;
  const code = "flowchart LR\n A[New draft] --> B[Saved on disk]";
  await page.goto("/");
  await page.locator("#file-new").click();
  await page.locator("#diagram-title").fill(title);
  await page.locator(".cm-content").fill(code);

  const draft = await waitForDraft(request, { title, code });
  expectPhysicalDraft(workspace.storagePath, draft, code);
  await expect(
    page.locator("#draft-list .file-entry").filter({ hasText: title }),
  ).toHaveCount(1);
  expect(existsSync(join(workspace.storagePath, "saved", `${name}.mmd`))).toBe(
    false,
  );

  await page.locator("#file-save").click();
  const response = await confirmSaveName(page, draft.id, name);
  expect(response.ok()).toBe(true);
  const saved = await response.json();
  expect(saved).toMatchObject({ name: `${name}.mmd`, code });
  await expect(page.locator("#file-save-dialog")).toBeHidden();
  expect(
    readFileSync(join(workspace.storagePath, "saved", `${name}.mmd`), "utf8"),
  ).toBe(code);
  expectDraftRemoved(workspace.storagePath, draft.id);
  await expect(
    page.locator("#draft-list .file-entry").filter({ hasText: title }),
  ).toHaveCount(0);

  const nextCode = "flowchart LR\n A[Next edit] --> B[A fresh working draft]";
  await page.locator(".cm-content").fill(nextCode);
  const nextDraft = await waitForDraft(request, {
    title: saved.title,
    sourceName: saved.name,
    code: nextCode,
  });
  expect(nextDraft.id).not.toBe(draft.id);
  expectPhysicalDraft(workspace.storagePath, nextDraft, nextCode);
  expect(
    readFileSync(join(workspace.storagePath, "saved", saved.name), "utf8"),
  ).toBe(code);
});

test("large folders have independent search and bounded pages without loading diagram sources", async ({
  page,
  request,
}, testInfo) => {
  test.setTimeout(60_000);
  const { storagePath } = await workspaceState(request);
  const prefix = `zz-pages-${testInfo.project.name}-${randomUUID().slice(0, 8)}`;
  const paths = [];
  const code = "flowchart LR\n A[Paged file] --> B[Opened on demand]";
  try {
    for (let index = 0; index < 32; index++) {
      const name = `${prefix}-${String(index).padStart(2, "0")}`;
      const saved = await seedSaved(request, { name, title: name, code });
      paths.push(join(storagePath, "saved", saved.name));
      const response = await request.post("/api/drafts", {
        data: { code, title: name },
      });
      expect(response.ok()).toBe(true);
      const draft = await response.json();
      paths.push(...Object.values(draftPaths(storagePath, draft.id)));
    }
    const listings = [];
    page.on("response", async (response) => {
      if (
        new URL(response.url()).pathname === "/api/workspace" &&
        response.ok()
      )
        listings.push(await response.json());
    });
    await page.goto("/");
    await page
      .getByRole("button", { name: "Show more saved files", exact: true })
      .click();
    await expect(
      page.getByRole("dialog", { name: "Browse files", exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole("tab", { name: "Saved", exact: true }),
    ).toHaveAttribute("aria-selected", "true");
    const savedSearch = page.getByRole("searchbox", {
      name: "Search saved files",
      exact: true,
    });
    const draftSearch = page.getByRole("searchbox", {
      name: "Search drafts",
      exact: true,
    });
    await savedSearch.fill(prefix);
    await page.getByRole("tab", { name: "Drafts", exact: true }).click();
    await draftSearch.fill(prefix);
    await expect(page.locator("#saved-page")).toHaveText("1–25 of 32");
    await expect(page.locator("#draft-page")).toHaveText("1–25 of 32");
    await expect(page.locator("#saved-browse-list .file-entry")).toHaveCount(
      25,
    );
    await expect(page.locator("#draft-browse-list .file-entry")).toHaveCount(
      25,
    );
    expect(
      await page.locator("#saved-list .file-entry").count(),
    ).toBeLessThanOrEqual(5);
    expect(
      await page.locator("#draft-list .file-entry").count(),
    ).toBeLessThanOrEqual(5);
    await page.getByRole("tab", { name: "Saved", exact: true }).click();
    await page
      .getByRole("button", { name: "Next saved files page", exact: true })
      .click();
    await expect(page.locator("#saved-page")).toHaveText("26–32 of 32");
    await expect(page.locator("#saved-browse-list .file-entry")).toHaveCount(7);
    await expect(
      page.getByRole("button", { name: "Next saved files page", exact: true }),
    ).toBeDisabled();
    await expect(page.locator("#draft-page")).toHaveText("1–25 of 32");
    await page
      .getByRole("button", { name: "Previous saved files page", exact: true })
      .click();
    await expect(page.locator("#saved-page")).toHaveText("1–25 of 32");
    await page.getByRole("tab", { name: "Drafts", exact: true }).click();
    await page
      .getByRole("button", { name: "Next drafts page", exact: true })
      .click();
    await expect(page.locator("#draft-page")).toHaveText("26–32 of 32");
    await page.getByRole("tab", { name: "Saved", exact: true }).click();
    await savedSearch.fill(`${prefix}-31`);
    await expect(page.locator("#saved-page")).toHaveText("1–1 of 1");
    await expect(page.locator("#saved-browse-list .file-entry")).toHaveCount(1);
    await page.locator("#saved-browse-list .file-entry").click();
    await expect(page.locator(".cm-content")).toHaveText(code, {
      useInnerText: true,
    });
    await expect(page.locator("#file-browser-dialog")).toBeHidden();
    const opened = (await workspaceState(request)).drafts.find(
      (draft) => draft.sourceName === `${prefix}-31.mmd`,
    );
    paths.push(...Object.values(draftPaths(storagePath, opened.id)));
    await page
      .getByRole("button", { name: "Show more saved files", exact: true })
      .click();
    await savedSearch.fill(`${prefix}-missing`);
    await expect(page.locator("#saved-browse-list")).toHaveText(
      "No matching saved files.",
    );
    await expect(page.locator("#saved-page")).toHaveText("0 of 0");
    expect(listings.length).toBeGreaterThan(2);
    for (const listing of listings) {
      expect(listing.saved.length).toBeLessThanOrEqual(25);
      expect(listing.drafts.length).toBeLessThanOrEqual(25);
      for (const entry of [...listing.saved, ...listing.drafts])
        expect(entry).not.toHaveProperty("code");
    }
    await page.setViewportSize({ width: 390, height: 844 });
    const folders = await page.locator("#file-browser-dialog").boundingBox();
    for (const id of ["saved-search", "saved-next"]) {
      const control = await page.locator(`#${id}`).boundingBox();
      expect(control.y).toBeGreaterThanOrEqual(folders.y);
      expect(control.y + control.height).toBeLessThanOrEqual(
        folders.y + folders.height,
      );
    }
  } finally {
    for (const path of paths) rmSync(path, { force: true });
  }
});

test("opening a saved diagram edits a distinct physical draft until Save overwrites the original", async ({
  page,
  request,
}, testInfo) => {
  const workspace = await workspaceState(request);
  const name = `overwrite-${testInfo.project.name}-${randomUUID()}`;
  const original = "flowchart LR\n A[Original] --> B[Unchanged]";
  const edited = "flowchart LR\n A[Edited copy] --> B[Explicit save]";
  const saved = await seedSaved(request, { name, title: name, code: original });
  const savedPath = join(workspace.storagePath, "saved", saved.name);
  await page.goto("/");
  const draft = await openSaved(page, saved);
  expect(draftPaths(workspace.storagePath, draft.id).source).not.toBe(
    savedPath,
  );
  expectPhysicalDraft(workspace.storagePath, draft, original);

  await page.locator(".cm-content").fill(edited);
  const updatedDraft = await waitForDraft(request, {
    title: draft.title,
    sourceName: saved.name,
    code: edited,
  });
  expect(updatedDraft.id).toBe(draft.id);
  expectPhysicalDraft(workspace.storagePath, updatedDraft, edited);
  expect(readFileSync(savedPath, "utf8")).toBe(original);

  const responsePromise = waitForPost(page, `/api/drafts/${draft.id}/save`);
  await page.locator("#file-save").click();
  const response = await responsePromise;
  expect(response.ok()).toBe(true);
  expect(await response.json()).toMatchObject({
    name: saved.name,
    code: edited,
  });
  await expect(page.locator("#file-save-dialog")).toBeHidden();
  expect(readFileSync(savedPath, "utf8")).toBe(edited);
  expectDraftRemoved(workspace.storagePath, draft.id);
});

test("Save As preserves the original saved diagram and removes the working draft", async ({
  page,
  request,
}, testInfo) => {
  const workspace = await workspaceState(request);
  const unique = `${testInfo.project.name}-${randomUUID()}`;
  const originalName = `original-${unique}`;
  const copyName = `copy-${unique}`;
  const original = "flowchart LR\n A[Original file] --> B[Preserved]";
  const edited = "flowchart LR\n A[Changed draft] --> B[Different file]";
  const saved = await seedSaved(request, {
    name: originalName,
    title: originalName,
    code: original,
  });
  await page.goto("/");
  const draft = await openSaved(page, saved);
  await page.locator(".cm-content").fill(edited);
  await waitForDraft(request, {
    title: draft.title,
    sourceName: saved.name,
    code: edited,
  });

  await page.locator("#file-save-as").click();
  const response = await confirmSaveName(page, draft.id, copyName);
  expect(response.ok()).toBe(true);
  expect(await response.json()).toMatchObject({
    name: `${copyName}.mmd`,
    code: edited,
  });
  expect(
    readFileSync(join(workspace.storagePath, "saved", saved.name), "utf8"),
  ).toBe(original);
  expect(
    readFileSync(
      join(workspace.storagePath, "saved", `${copyName}.mmd`),
      "utf8",
    ),
  ).toBe(edited);
  expectDraftRemoved(workspace.storagePath, draft.id);
  await expect(page.locator("#file-save-dialog")).toBeHidden();
});

test("a Save As name collision preserves the draft, editor, and existing saved files", async ({
  page,
  request,
}, testInfo) => {
  const workspace = await workspaceState(request);
  const unique = `${testInfo.project.name}-${randomUUID()}`;
  const original = await seedSaved(request, {
    name: `source-${unique}`,
    title: `Source ${unique}`,
    code: "flowchart LR\n A[Source] --> B[Must remain unchanged]",
  });
  const existing = await seedSaved(request, {
    name: `existing-${unique}`,
    title: `Existing ${unique}`,
    code: "flowchart LR\n A[Existing destination] --> B[Must survive]",
  });
  const edited =
    "flowchart LR\n A[Unsaved edits] --> B[Retained after collision]";
  await page.goto("/");
  const draft = await openSaved(page, original);
  await page.locator(".cm-content").fill(edited);
  await waitForDraft(request, {
    title: draft.title,
    sourceName: original.name,
    code: edited,
  });

  await page.locator("#file-save-as").click();
  const response = await confirmSaveName(page, draft.id, existing.name);
  expect(response.status()).toBe(409);
  const error = await response.json();
  expect(error.error).toEqual(expect.any(String));
  expect(error.code).toEqual(expect.any(String));
  await expect(page.locator("#file-save-dialog")).toBeVisible();
  await expect(page.locator("#save-file-error")).toBeVisible();
  await expect(page.locator("#save-file-error")).not.toBeEmpty();
  await expect(page.locator(".cm-content")).toHaveText(edited, {
    useInnerText: true,
  });
  await expect(page.locator("#diagram-title")).toHaveValue(draft.title);
  expectPhysicalDraft(workspace.storagePath, draft, edited);
  expect(
    readFileSync(join(workspace.storagePath, "saved", original.name), "utf8"),
  ).toBe(original.code);
  expect(
    readFileSync(join(workspace.storagePath, "saved", existing.name), "utf8"),
  ).toBe(existing.code);
  const retainedResponse = await request.get(`/api/drafts/${draft.id}`);
  expect(retainedResponse.ok()).toBe(true);
  expect(await retainedResponse.json()).toMatchObject({
    id: draft.id,
    sourceName: original.name,
    code: edited,
  });
});

test("reloading resumes the same physical draft and continues saving edits to it", async ({
  page,
  request,
}, testInfo) => {
  const workspace = await workspaceState(request);
  const title = `Resume ${testInfo.project.name}-${randomUUID()}`;
  const code = "flowchart LR\n A[Draft before reload] --> B[Resume here]";
  const nextCode =
    "flowchart LR\n A[Draft after reload] --> B[Same physical file]";
  await page.goto("/");
  await page.locator("#file-new").click();
  await page.locator("#diagram-title").fill(title);
  await page.locator(".cm-content").fill(code);
  const draft = await waitForDraft(request, { title, code });
  expectPhysicalDraft(workspace.storagePath, draft, code);

  await page.reload();
  await expect(page.locator(".cm-content")).toHaveText(code, {
    useInnerText: true,
  });
  await expect(page.locator("#diagram-title")).toHaveValue(title);
  const resumed = await workspaceState(request);
  expect(
    resumed.drafts
      .filter((entry) => entry.title === title)
      .map((entry) => entry.id),
  ).toEqual([draft.id]);

  await page.locator(".cm-content").fill(nextCode);
  const updated = await waitForDraft(request, { title, code: nextCode });
  expect(updated.id).toBe(draft.id);
  expectPhysicalDraft(workspace.storagePath, updated, nextCode);
});
