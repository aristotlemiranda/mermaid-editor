const AUTOSAVE_DELAY = 400;
const PAGE_SIZE = 25;
const SIDEBAR_SIZE = 5;
const UNTITLED = "Untitled diagram";
const SERVICE_MESSAGE =
  "Local file service unavailable. Run npm run start and open the local app to use disk folders.";

export function setupDocuments({
  getCode,
  setCode,
  getTitle,
  setTitle,
  setReadOnly,
  notify,
}) {
  const element = (id) => document.getElementById(id);
  const newButton = element("file-new");
  const saveButton = element("file-save");
  const saveAsButton = element("file-save-as");
  const refreshButton = element("file-refresh");
  const draftList = element("draft-list");
  const savedList = element("saved-list");
  const status = element("file-status");
  const storageLocation = element("storage-location");
  const activeLabel = element("active-file-label");
  const saveDialog = element("file-save-dialog");
  const saveForm = element("save-file-form");
  const nameInput = element("save-file-name");
  const saveError = element("save-file-error");
  const saveConfirm = element("save-file-confirm");
  const browseDialog = element("file-browser-dialog");
  const browseError = element("file-browser-error");
  const folders = Object.fromEntries(
    ["draft", "saved"].map((key) => [
      key,
      {
        query: "",
        offset: 0,
        more: element(`${key}-show-more`),
        tab: element(`${key}-browse-tab`),
        panel: element(`${key}-browse-panel`),
        list: element(`${key}-browse-list`),
        search: element(`${key}-search`),
        previous: element(`${key}-previous`),
        next: element(`${key}-next`),
        label: element(`${key}-page`),
      },
    ]),
  );

  let active = { kind: "new" };
  let workspace = { drafts: [], saved: [] };
  let listing = { drafts: [], saved: [] };
  let available = false;
  let busy = false;
  let allowUnload = false;
  let loading = false;
  let dirty = false;
  let revision = 0;
  let documentGeneration = 0;
  let autosaveTimer;
  let operations = Promise.resolve();
  let activeStorageKey;
  let saveAs = false;
  let dialogDocument;
  let listingRevision = 0;
  let listingPending = false;
  let searchTimer;

  function enqueue(action) {
    const operation = operations.then(action);
    operations = operation.catch(() => {});
    return operation;
  }

  function updateControls() {
    newButton.disabled = busy;
    saveButton.disabled = busy || !available;
    saveAsButton.disabled = busy || !available;
    refreshButton.disabled = busy || location.protocol === "file:";
    saveConfirm.disabled = busy || !available;
    nameInput.disabled = busy;
    saveDialog.dataset.busy = String(busy);
    browseDialog.dataset.busy = String(busy);
    for (const button of document.querySelectorAll(".file-entry, .file-delete")) {
      button.disabled =
        busy || !available || (listingPending && browseDialog.contains(button));
    }
    for (const [key, folder] of Object.entries(folders)) {
      const page = listing[`${key}Page`];
      folder.more.disabled = busy || !available;
      folder.tab.disabled = busy;
      folder.search.disabled = busy || !available;
      folder.previous.disabled =
        busy || !available || listingPending || !page || page.offset === 0;
      folder.next.disabled =
        busy ||
        !available ||
        listingPending ||
        !page ||
        page.offset + page.limit >= page.total;
    }
  }

  function updateActiveLabel() {
    const title = getTitle().trim() || UNTITLED;
    activeLabel.textContent =
      active.kind === "saved"
        ? active.name
        : active.kind === "draft"
          ? `${title} · Draft${active.sourceName ? ` of ${active.sourceName}` : ""}`
          : `${title} · New`;
  }

  function rememberActive() {
    if (!activeStorageKey) return;
    try {
      if (active.kind === "draft") {
        localStorage.setItem(
          activeStorageKey,
          JSON.stringify({ kind: "draft", id: active.id }),
        );
      } else if (active.kind === "saved") {
        localStorage.setItem(
          activeStorageKey,
          JSON.stringify({ kind: "saved", name: active.name }),
        );
      } else {
        localStorage.removeItem(activeStorageKey);
      }
    } catch {
      // Disk files still work when browser storage is unavailable.
    }
  }

  function serviceError() {
    const error = new Error(SERVICE_MESSAGE);
    error.unavailable = true;
    return error;
  }

  async function request(path, { method = "GET", body } = {}) {
    let response;
    try {
      response = await fetch(path, {
        method,
        credentials: "same-origin",
        cache: "no-store",
        headers: {
          Accept: "application/json",
          ...(body === undefined ? {} : { "Content-Type": "application/json" }),
        },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      });
    } catch {
      throw serviceError();
    }
    let result;
    try {
      result = await response.json();
    } catch {
      throw serviceError();
    }
    if (!response.ok) {
      const error = new Error(
        result.error || "The local file operation failed.",
      );
      error.status = response.status;
      throw error;
    }
    return result;
  }

  function showError(error, inDialog = false) {
    if (error.unavailable) available = false;
    status.textContent = error.message;
    if (inDialog) saveError.textContent = error.message;
    if (browseDialog.open) browseError.textContent = error.message;
    notify(error.message);
    updateControls();
  }

  function makeEntry(title, origin, selected, open) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = `file-entry${selected ? " active" : ""}`;
    button.disabled = busy || !available;
    if (selected) button.setAttribute("aria-current", "true");
    const titleText = document.createElement("span");
    titleText.className = "file-entry-title";
    titleText.textContent = title;
    const originText = document.createElement("span");
    originText.className = "file-entry-origin";
    originText.textContent = origin;
    button.append(titleText, originText);
    button.addEventListener("click", open);
    return button;
  }

  function renderEntries(list, entries, key, query = "") {
    const isDraft = key === "draft";
    const { permissions = [] } = browseDialog.contains(list) ? listing : workspace;
    const mayDelete = permissions.includes(isDraft ? "deleteDraft" : "deleteSaved");
    list.replaceChildren(
      ...entries.map((entry) => {
        const open = isDraft
          ? makeEntry(
              entry.title || UNTITLED,
              entry.sourceName ? `Copy of ${entry.sourceName}` : "New diagram",
              active.kind === "draft" && active.id === entry.id,
              () => openDraft(entry.id),
            )
          : makeEntry(
              entry.title || entry.name,
              entry.name,
              active.kind === "saved" && active.name === entry.name,
              () => openSaved(entry.name),
            );
        if (!mayDelete) return open;
        const remove = document.createElement("button");
        remove.type = "button";
        remove.className = "button quiet file-delete";
        remove.textContent = "Delete";
        remove.setAttribute("aria-label", isDraft
          ? `Delete draft ${entry.title || UNTITLED}`
          : `Delete saved file ${entry.name}`);
        remove.addEventListener("click", () => deleteFile(entry, isDraft));
        const row = document.createElement("div");
        row.className = "file-row";
        row.append(open, remove);
        return row;
      }),
    );
    if (!entries.length) {
      const empty = document.createElement("p");
      empty.textContent = query
        ? `No matching ${key === "draft" ? "drafts" : "saved files"}.`
        : `No ${key === "draft" ? "drafts" : "saved files"} yet.`;
      list.append(empty);
    }
  }

  function renderBrowseLists() {
    for (const [key, folder] of Object.entries(folders)) {
      const page = listing[`${key}Page`];
      renderEntries(
        folder.list,
        listing[key === "draft" ? "drafts" : "saved"],
        key,
        folder.query,
      );
      folder.label.textContent = page?.total
        ? `${page.offset + 1}–${Math.min(page.offset + page.limit, page.total)} of ${page.total}`
        : "0 of 0";
    }
  }

  function renderLists() {
    renderEntries(draftList, workspace.drafts, "draft");
    renderEntries(savedList, workspace.saved, "saved");
    element("draft-count").textContent = String(
      workspace.draftCount ?? workspace.drafts.length,
    );
    element("saved-count").textContent = String(
      workspace.savedCount ?? workspace.saved.length,
    );
    renderBrowseLists();
  }

  function validateListing(result) {
    if (
      typeof result.storagePath !== "string" ||
      !Array.isArray(result.drafts) ||
      !Array.isArray(result.saved) ||
      !result.draftPage ||
      !result.savedPage
    )
      throw serviceError();
  }

  async function loadListing() {
    const currentListing = listingRevision;
    const params = new URLSearchParams();
    for (const [key, folder] of Object.entries(folders)) {
      params.set(`${key}Limit`, PAGE_SIZE);
      params.set(`${key}Offset`, folder.offset);
      params.set(`${key}Query`, folder.query);
    }
    const result = await request(`/api/workspace?${params}`);
    validateListing(result);
    if (currentListing !== listingRevision || !browseDialog.open) return;
    listing = result;
    for (const [key, folder] of Object.entries(folders))
      folder.offset = result[`${key}Page`].offset;
    listingPending = false;
    browseError.textContent = "";
    renderBrowseLists();
    updateControls();
  }

  async function refreshWorkspace() {
    const result = await request(
      `/api/workspace?draftLimit=${SIDEBAR_SIZE}&savedLimit=${SIDEBAR_SIZE}`,
    );
    validateListing(result);
    workspace = result;
    activeStorageKey = `mermaid-studio-files-active-v1:${result.storagePath}`;
    storageLocation.textContent = result.storagePath;
    available = true;
    renderLists();
    updateControls();
    if (browseDialog.open) await loadListing();
  }

  function refreshListing() {
    const currentListing = listingRevision;
    enqueue(async () => {
      if (currentListing !== listingRevision) return;
      try {
        await loadListing();
      } catch (error) {
        showError(error);
      } finally {
        if (currentListing === listingRevision) listingPending = false;
        updateControls();
      }
    });
  }

  function selectFolder(key, focus = false) {
    for (const [name, folder] of Object.entries(folders)) {
      const selected = name === key;
      folder.panel.hidden = !selected;
      folder.tab.setAttribute("aria-selected", String(selected));
      folder.tab.tabIndex = selected ? 0 : -1;
    }
    if (focus) folders[key].tab.focus();
  }

  for (const [key, folder] of Object.entries(folders)) {
    folder.more.addEventListener("click", () => {
      selectFolder(key);
      listingRevision++;
      listingPending = true;
      browseError.textContent = "";
      browseDialog.showModal();
      folder.search.focus();
      updateControls();
      refreshListing();
    });
    folder.tab.addEventListener("click", () => selectFolder(key));
    folder.tab.addEventListener("keydown", (event) => {
      if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key))
        return;
      event.preventDefault();
      selectFolder(
        event.key === "Home"
          ? "draft"
          : event.key === "End"
            ? "saved"
            : key === "draft"
              ? "saved"
              : "draft",
        true,
      );
    });
    folder.search.addEventListener("input", () => {
      folder.query = folder.search.value;
      folder.offset = 0;
      listingRevision++;
      listingPending = true;
      updateControls();
      clearTimeout(searchTimer);
      searchTimer = setTimeout(refreshListing, 200);
    });
    for (const [button, direction] of [
      [folder.previous, -1],
      [folder.next, 1],
    ]) {
      button.addEventListener("click", () => {
        folder.offset = Math.max(0, folder.offset + direction * PAGE_SIZE);
        listingRevision++;
        listingPending = true;
        updateControls();
        refreshListing();
      });
    }
  }

  browseDialog.addEventListener("close", () => {
    clearTimeout(searchTimer);
    listingRevision++;
    listingPending = false;
    updateControls();
  });

  function loadDocument(value, kind, { resetHistory = true } = {}) {
    loading = true;
    try {
      active = { ...value, kind };
      setTitle(value.title || UNTITLED);
      setCode(value.code, { resetHistory });
      revision++;
      documentGeneration++;
      dirty = false;
    } finally {
      loading = false;
    }
    rememberActive();
    updateActiveLabel();
    renderLists();
  }

  function createDraft({ code, title }) {
    return request("/api/drafts", { method: "POST", body: { code, title } });
  }

  async function persistCurrent({ force = false } = {}) {
    if (!dirty && (!force || active.kind === "draft")) return;
    if (!available) throw serviceError();
    let wrote = false;
    while (dirty || (force && active.kind !== "draft")) {
      const snapshot = { code: getCode(), title: getTitle(), revision };
      let persisted;
      if (active.kind === "new") {
        persisted = await createDraft(snapshot);
      } else if (active.kind === "saved") {
        const draft = await request(
          `/api/saved/${encodeURIComponent(active.name)}/open`,
          { method: "POST", body: {} },
        );
        // Keep the editor snapshot while creating its origin-linked draft.
        active = { ...draft, kind: "draft" };
        rememberActive();
        persisted =
          draft.code === snapshot.code && draft.title === snapshot.title
            ? draft
            : await request(`/api/drafts/${encodeURIComponent(draft.id)}`, {
                method: "PUT",
                body: { code: snapshot.code, title: snapshot.title },
              });
      } else {
        try {
          persisted = await request(`/api/drafts/${encodeURIComponent(active.id)}`, {
            method: "PUT",
            body: { code: snapshot.code, title: snapshot.title },
          });
        } catch (error) {
          if (error.status !== 404) throw error;
          // Another user may have deleted the shared draft while this editor was open.
          persisted = await createDraft(snapshot);
        }
      }
      active = { ...persisted, kind: "draft" };
      wrote = true;
      force = false;
      // A response acknowledges only the snapshot sent with that request.
      dirty =
        revision !== snapshot.revision ||
        getCode() !== snapshot.code ||
        getTitle() !== snapshot.title;
      rememberActive();
      updateActiveLabel();
    }
    if (wrote) await refreshWorkspace();
    status.textContent = "Draft saved to disk";
  }

  function scheduleAutosave() {
    clearTimeout(autosaveTimer);
    if (!available || busy) return;
    autosaveTimer = setTimeout(() => {
      enqueue(async () => {
        if (!dirty || !available) return;
        try {
          await persistCurrent();
        } catch (error) {
          showError(error);
        }
      });
    }, AUTOSAVE_DELAY);
  }

  function runLocked(action, { inDialog = false } = {}) {
    if (busy) return Promise.resolve(false);
    busy = true;
    clearTimeout(autosaveTimer);
    setReadOnly(true);
    updateControls();
    return enqueue(async () => {
      let completed = false;
      try {
        await action();
        completed = true;
      } catch (error) {
        showError(error, inDialog);
      } finally {
        busy = false;
        setReadOnly(false);
        updateControls();
        if (completed && dirty) scheduleAutosave();
      }
      return completed;
    });
  }

  function openDraft(id) {
    runLocked(async () => {
      await persistCurrent();
      const draft = await request(`/api/drafts/${encodeURIComponent(id)}`);
      loadDocument(draft, "draft");
      browseDialog.close();
      status.textContent =
        "Editing draft · saved files stay unchanged until Save";
    });
  }

  function deleteFile(entry, isDraft) {
    const name = isDraft ? entry.title || UNTITLED : entry.name;
    const folder = isDraft ? "drafts" : "saved";
    if (!window.confirm(`Delete "${name}" from the shared ${isDraft ? "Drafts" : "Saved"} folder?`))
      return;
    runLocked(async () => {
      const deletingActiveDraft = isDraft && active.kind === "draft" && active.id === entry.id;
      if (!deletingActiveDraft) await persistCurrent();
      const deletingActiveSaved = !isDraft && active.kind === "saved" && active.name === entry.name;
      await request(`/api/${folder}/${encodeURIComponent(isDraft ? entry.id : entry.name)}`, { method: "DELETE" });
      if (deletingActiveDraft || deletingActiveSaved)
        loadDocument({ code: "", title: UNTITLED }, "new");
      await refreshWorkspace();
      const message = isDraft ? "Draft deleted" : "Saved file deleted";
      status.textContent = message;
      notify(message);
    });
  }

  function openSaved(name) {
    runLocked(async () => {
      await persistCurrent();
      const draft = await request(
        `/api/saved/${encodeURIComponent(name)}/open`,
        { method: "POST", body: {} },
      );
      loadDocument(draft, "draft");
      browseDialog.close();
      await refreshWorkspace();
      status.textContent = `Editing draft of ${draft.sourceName || name}`;
    });
  }

  function openSaveDialog(asNewName) {
    if (!available || busy) return;
    saveAs = asNewName;
    const documentIdentity = documentGeneration;
    if (dialogDocument !== documentIdentity || !nameInput.value) {
      const origin = active.sourceName || active.name;
      nameInput.value = origin
        ? `${origin.replace(/\.mmd$/i, "")} copy.mmd`
        : `${getTitle().trim() || UNTITLED}.mmd`;
      dialogDocument = documentIdentity;
    }
    saveError.textContent = "";
    saveDialog.showModal();
    nameInput.focus();
    nameInput.select();
  }

  newButton.addEventListener("click", () => {
    runLocked(async () => {
      await persistCurrent();
      loadDocument({ code: "", title: UNTITLED }, "new");
      status.textContent = available ? "New diagram" : SERVICE_MESSAGE;
    });
  });

  saveButton.addEventListener("click", () => {
    if (
      active.kind === "new" ||
      (active.kind === "draft" && !active.sourceName)
    ) {
      openSaveDialog(false);
      return;
    }
    runLocked(async () => {
      await persistCurrent();
      if (active.kind === "saved") {
        status.textContent = "Saved file is up to date";
        return;
      }
      if (!active.sourceName) return;
      const saved = await request(
        `/api/drafts/${encodeURIComponent(active.id)}/save`,
        { method: "POST", body: {} },
      );
      loadDocument(saved, "saved", { resetHistory: false });
      await refreshWorkspace();
      status.textContent = `Saved ${saved.name}`;
      notify(`Saved ${saved.name}`);
    }).then((completed) => {
      if (completed && active.kind === "draft" && !active.sourceName)
        openSaveDialog(false);
    });
  });

  saveAsButton.addEventListener("click", () => openSaveDialog(true));

  saveDialog.addEventListener("cancel", (event) => {
    if (busy) event.preventDefault();
  });

  saveForm.addEventListener("submit", (event) => {
    event.preventDefault();
    if (busy || !available) return;
    const name = nameInput.value;
    saveError.textContent = "";
    runLocked(
      async () => {
        await persistCurrent({ force: true });
        const saved = await request(
          `/api/drafts/${encodeURIComponent(active.id)}/save`,
          {
            method: "POST",
            body: { name, ...(saveAs ? { saveAs: true } : {}) },
          },
        );
        loadDocument(saved, "saved", { resetHistory: false });
        // Close only after the server confirms that the saved file was written.
        saveDialog.close();
        await refreshWorkspace();
        status.textContent = `Saved ${saved.name}`;
        notify(`Saved ${saved.name}`);
      },
      { inDialog: true },
    );
  });

  refreshButton.addEventListener("click", () => {
    runLocked(async () => {
      await refreshWorkspace();
      await persistCurrent();
      status.textContent = dirty
        ? "Draft changes pending"
        : active.kind === "draft"
          ? "Draft saved to disk"
          : "Local folders refreshed";
    });
  });

  function changed() {
    if (loading) return;
    revision++;
    dirty = true;
    updateActiveLabel();
    status.textContent = available ? "Draft changes pending" : SERVICE_MESSAGE;
    scheduleAutosave();
  }

  window.addEventListener("beforeunload", (event) => {
    if (!dirty || allowUnload) return;
    event.preventDefault();
    event.returnValue = "";
  });

  updateActiveLabel();
  renderLists();
  updateControls();
  if (location.protocol === "file:") {
    status.textContent = SERVICE_MESSAGE;
    storageLocation.textContent = "Disk folders require the local app service";
  } else {
    status.textContent = "Connecting to local folders…";
    runLocked(async () => {
      await refreshWorkspace();
      let previous;
      try {
        previous = JSON.parse(localStorage.getItem(activeStorageKey));
      } catch {
        // A fresh browser starts with its existing editor contents.
      }
      try {
        if (previous?.kind === "draft" && typeof previous.id === "string") {
          const draft = await request(
            `/api/drafts/${encodeURIComponent(previous.id)}`,
          );
          loadDocument(draft, "draft");
        } else if (
          previous?.kind === "saved" &&
          typeof previous.name === "string"
        ) {
          const saved = await request(
            `/api/saved/${encodeURIComponent(previous.name)}`,
          );
          loadDocument(saved, "saved");
        }
      } catch (error) {
        if (error.status !== 404) throw error;
        rememberActive();
      }
      status.textContent =
        active.kind === "draft"
          ? "Resumed draft from disk"
          : active.kind === "saved"
            ? `Opened ${active.name}`
            : "Local folders ready";
    });
  }

  return {
    changed,
    flush: () => runLocked(() => persistCurrent()),
    allowUnload: () => {
      allowUnload = true;
    },
  };
}
