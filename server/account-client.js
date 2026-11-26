import { setupProfile } from "/profile-client.js";

const $ = (id) => document.getElementById(id);
const pageError = $("page-error");
setupProfile();

function showError(element, message = "") {
  element.textContent = message;
  element.hidden = !message;
}

async function request(path, body, method = body === undefined ? "GET" : "POST", { keepalive } = {}) {
  const response = await fetch(path, {
    method,
    keepalive,
    ...(body === undefined ? {} : {
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }),
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error);
  return result;
}

function action(button, eventName, task, error = pageError) {
  button.addEventListener(eventName, async (event) => {
    event.preventDefault();
    const submit = event.submitter || button;
    if (submit.disabled) return;
    submit.disabled = true;
    showError(error);
    try {
      await task();
    } catch (failure) {
      showError(error, failure instanceof TypeError ? "Cannot reach the local service." : failure.message);
    } finally {
      submit.disabled = false;
    }
  });
}

function setupGroups() {
  const form = $("group-form");
  if (!form) return;
  const path = "/api/admin/groups";
  const select = $("group-select");
  const add = $("new-group");
  const remove = $("delete-group");
  const status = $("group-status");
  const error = $("group-error");
  const nameInput = form.elements.namedItem("name");
  const membership = $("group-membership");
  const panes = [
    { pane: $("group-available-pane"), move: $("group-add-members"), isMember: false },
    { pane: $("group-members-pane"), move: $("group-remove-members"), isMember: true },
  ];
  const selected = new Set();
  let members = new Set();
  let groups = [];
  let users = [];
  let draggedUser;
  let statusTimer;

  function updateArrows() {
    for (const { move, isMember } of panes)
      move.disabled = ![...selected].some((username) => members.has(username) === isMember);
  }

  function clearDrag() {
    draggedUser = undefined;
    for (const { pane } of panes) pane.classList.remove("drop-target");
  }

  function renderMembers() {
    clearDrag();
    for (const { pane, isMember } of panes) {
      const rows = users.filter((username) => members.has(username) === isMember);
      pane.querySelector("ul").replaceChildren(...rows.map((username) => {
        const row = document.createElement("li");
        const button = document.createElement("button");
        button.type = "button";
        button.draggable = true;
        button.textContent = username;
        button.setAttribute("aria-pressed", String(selected.has(username)));
        button.addEventListener("click", () => {
          if (!selected.delete(username)) selected.add(username);
          button.setAttribute("aria-pressed", String(selected.has(username)));
          updateArrows();
        });
        button.addEventListener("dragstart", (event) => {
          if (membership.disabled) {
            event.preventDefault();
            return;
          }
          draggedUser = username;
          event.dataTransfer.effectAllowed = "move";
          event.dataTransfer.setData("text/plain", username);
        });
        button.addEventListener("dragend", clearDrag);
        row.append(button);
        return row;
      }));
      pane.querySelector("p").hidden = rows.length > 0;
    }
    updateArrows();
  }

  function moveUsers(usernames, toMembers) {
    for (const username of usernames) {
      if (toMembers) members.add(username);
      else members.delete(username);
      selected.delete(username);
    }
    renderMembers();
    const { pane } = panes.find(({ isMember }) => isMember === toMembers);
    [...pane.querySelectorAll("button")]
      .find((button) => button.textContent === usernames[0])?.focus();
  }

  for (const { pane, move, isMember } of panes) {
    move.addEventListener("click", () => {
      moveUsers([...selected].filter((username) => members.has(username) === isMember), !isMember);
    });
    pane.addEventListener("dragover", (event) => {
      if (!draggedUser || members.has(draggedUser) === isMember) return;
      event.preventDefault();
      event.dataTransfer.dropEffect = "move";
      pane.classList.add("drop-target");
    });
    pane.addEventListener("dragleave", (event) => {
      if (!pane.contains(event.relatedTarget)) pane.classList.remove("drop-target");
    });
    pane.addEventListener("drop", (event) => {
      if (!draggedUser || members.has(draggedUser) === isMember) return;
      event.preventDefault();
      moveUsers([draggedUser], isMember);
    });
  }

  function edit(group) {
    select.value = group?.id ?? "";
    nameInput.value = group?.name ?? "";
    nameInput.readOnly = group?.id === "default";
    remove.hidden = !group || group.id === "default";
    for (const checkbox of form.querySelectorAll('[name="permission"]'))
      checkbox.checked = group?.permissions.includes(checkbox.value) ?? false;
    members = new Set(group?.members);
    selected.clear();
    renderMembers();
    form.hidden = false;
    hideStatus();
    showError(error);
  }

  async function load(preferred = select.value, { keepEdits = false } = {}) {
    const listing = await request(path);
    const previousUsers = users;
    ({ groups, users } = listing);
    if (keepEdits && !form.hidden) {
      const savedGroup = groups.find(({ id }) => id === select.value);
      for (const username of savedGroup?.members ?? []) {
        if (!previousUsers.includes(username)) members.add(username);
      }
      const currentUsers = new Set(users);
      for (const username of members) if (!currentUsers.has(username)) members.delete(username);
      for (const username of selected) if (!currentUsers.has(username)) selected.delete(username);
      renderMembers();
      return;
    }
    select.replaceChildren(...groups.map(({ id, name }) => new Option(name, id)));
    edit(groups.find(({ id }) => id === preferred) ?? groups[0]);
    select.disabled = false;
    add.disabled = false;
  }

  function hideStatus() {
    clearTimeout(statusTimer);
    status.hidden = true;
  }

  function showStatus(message) {
    status.textContent = message;
    status.hidden = false;
    statusTimer = setTimeout(hideStatus, 3500);
  }

  select.addEventListener("change", () => edit(groups.find(({ id }) => id === select.value)));
  add.addEventListener("click", () => {
    edit();
    nameInput.focus();
  });
  action(form, "submit", async () => {
    hideStatus();
    const data = new FormData(form);
    const id = select.value;
    const controls = [select, add, remove, nameInput, $("group-permissions"), membership];
    for (const control of controls) control.disabled = true;
    try {
      const saved = await request(id ? `${path}/${id}` : path, {
        name: data.get("name"),
        permissions: data.getAll("permission"),
        members: [...members],
      }, id ? "PUT" : "POST");
      await load(saved.id);
      showStatus("Group saved.");
    } finally {
      for (const control of controls) control.disabled = false;
    }
  }, error);
  action(remove, "click", async () => {
    if (!window.confirm(`Delete group "${nameInput.value}" and remove its grants from members?`)) return;
    hideStatus();
    await request(`${path}/${select.value}`, undefined, "DELETE");
    await load();
    showStatus("Group deleted.");
  }, error);
  load().catch((failure) => showError(error, failure.message));
  return () => load(select.value, { keepEdits: true });
}

let pendingTheme;
const themeSelect = $("page-theme");
if (themeSelect) {
  const root = document.documentElement;
  action(themeSelect, "change", async () => {
    pendingTheme = request("/api/auth/preferences", { pageTheme: themeSelect.value }, "PATCH", { keepalive: true });
    try {
      const { pageTheme } = await pendingTheme;
      root.dataset.pageTheme = pageTheme;
    } catch (error) {
      themeSelect.value = root.dataset.pageTheme;
      throw error;
    } finally {
      pendingTheme = undefined;
    }
  }, $("profile-theme-error"));
}

const loginForm = $("login-form");
if (loginForm) {
  action(loginForm, "submit", async () => {
    const admin = loginForm.dataset.admin === "true";
    const session = await request(admin ? "/api/auth/admin-login" : "/api/auth/login",
      Object.fromEntries(new FormData(loginForm)));
    location.replace(session.role === "admin" ? "/admin" : "/");
  });
} else if ($("setup-dialog")) {
  const { admin, remove: canRemove } = $("user-management").dataset;
  const refreshGroups = setupGroups();
  const dialog = $("setup-dialog");
  const confirmForm = $("confirm-setup");
  const setupError = $("setup-error");
  const closeSetup = $("close-setup");
  const image = dialog.querySelector("img");
  const key = dialog.querySelector("code");
  const removeDialog = $("remove-user-dialog");
  const removeName = $("remove-user-name");
  const removeError = $("remove-user-error");
  const cancelRemove = $("cancel-remove-user");
  const confirmRemove = $("confirm-remove-user");
  const credentialDialog = $("admin-credential-dialog");
  const credentialForm = $("admin-credential-form");
  const credentialError = $("admin-credential-error");
  const submitCredential = $("submit-admin-credential");
  const cancelCredential = $("cancel-admin-credential");
  const credentialActions = {
    reset: {
      title: "Reset authenticator",
      description: "Your current key stays active until you confirm a code from the new key.",
      submit: "Generate new setup key",
      path: "/api/admin/totp/reset",
    },
    disable: {
      title: "Disable authenticator",
      description: "You’ll use your administrator password to sign in after disabling the authenticator.",
      submit: "Disable authenticator",
      path: "/api/admin/totp/disable",
    },
    password: {
      title: "Change administrator password",
      description: "Use 12 to 256 characters for your new password.",
      submit: "Change password",
      path: "/api/admin/password",
    },
  };
  let credentialAction;
  let setupMode;

  function openSetup({ username, secret, qr }, mode = "user") {
    setupMode = mode;
    $("setup-title").textContent = `Authenticator setup for ${username}`;
    image.src = qr;
    key.textContent = secret;
    confirmForm.hidden = mode === "user";
    dialog.showModal();
  }

  function setAuthenticatorState(enrolled, message) {
    $("admin-status").textContent = message;
    $("enable-totp").hidden = enrolled;
    $("reset-totp").hidden = !enrolled;
    $("disable-totp").hidden = !enrolled;
  }

  for (const button of document.querySelectorAll("[data-admin-action]")) {
    button.addEventListener("click", () => {
      credentialAction = button.dataset.adminAction;
      const { title, description, submit } = credentialActions[credentialAction];
      const changingPassword = credentialAction === "password";
      $("admin-credential-title").textContent = title;
      $("admin-credential-description").textContent = description;
      $("new-password-fields").hidden = !changingPassword;
      credentialForm.elements.newPassword.required = changingPassword;
      credentialForm.elements.confirmPassword.required = changingPassword;
      submitCredential.textContent = submit;
      submitCredential.className = credentialAction === "disable" ? "danger" : "primary";
      credentialDialog.showModal();
    });
  }
  cancelCredential.addEventListener("click", () => credentialDialog.close());
  credentialDialog.addEventListener("cancel", (event) => {
    if (submitCredential.disabled) event.preventDefault();
  });
  credentialDialog.addEventListener("close", () => {
    credentialForm.reset();
    showError(credentialError);
  });
  action(credentialForm, "submit", async () => {
    const { password, newPassword, confirmPassword } = credentialForm.elements;
    const body = { password: password.value };
    if (credentialAction === "password") {
      if (newPassword.value !== confirmPassword.value) throw new Error("The new passwords do not match.");
      body.newPassword = newPassword.value;
    }
    cancelCredential.disabled = true;
    try {
      const result = await request(credentialActions[credentialAction].path, body);
      credentialDialog.close();
      if (credentialAction === "reset") openSetup(result, "reset");
      else if (credentialAction === "disable") {
        setAuthenticatorState(false, "Authenticator disabled. Use your administrator password to sign in.");
        $("enable-totp").focus();
      } else {
        const status = $("admin-password-status");
        status.textContent = "Administrator password changed.";
        status.hidden = false;
      }
    } finally {
      cancelCredential.disabled = false;
    }
  }, credentialError);

  function renderUsers(users) {
    const status = $("user-list-status");
    status.hidden = users.length > 0;
    status.textContent = "No users yet.";
    $("user-list").replaceChildren(...users.map((username) => {
      const row = document.createElement("li");
      const name = document.createElement("span");
      name.textContent = username;
      const button = document.createElement("button");
      button.textContent = "Show setup QR";
      button.setAttribute("aria-label", `Show setup QR for ${username}`);
      action(button, "click", async () => {
        openSetup(await request(`/api/admin/users/${encodeURIComponent(username)}/enrollment`));
      });
      const remove = document.createElement("button");
      remove.textContent = "Remove";
      remove.setAttribute("aria-label", `Remove ${username}`);
      remove.addEventListener("click", () => {
        removeName.textContent = username;
        showError(removeError);
        removeDialog.showModal();
      });
      const controls = document.createElement("div");
      controls.className = "user-actions";
      if (admin === "true") controls.append(button);
      if (canRemove === "true") controls.append(remove);
      row.append(name, controls);
      return row;
    }));
  }

  async function refreshUsers() {
    const { users } = await request("/api/admin/users");
    renderUsers(users);
  }

  cancelRemove.addEventListener("click", () => removeDialog.close());
  removeDialog.addEventListener("cancel", (event) => {
    if (confirmRemove.disabled) event.preventDefault();
  });
  action(confirmRemove, "click", async () => {
    const username = removeName.textContent;
    cancelRemove.disabled = true;
    try {
      const { users } = await request(
        `/api/admin/users/${encodeURIComponent(username)}`, undefined, "DELETE",
      );
      removeDialog.close();
      renderUsers(users);
      const status = $("user-list-status");
      status.textContent = `${username} removed.${users.length ? "" : " No users yet."}`;
      status.hidden = false;
      await refreshGroups?.();
    } finally {
      cancelRemove.disabled = false;
    }
  }, removeError);

  const createUser = $("create-user");
  const settings = $("session-settings");
  const settingsStatus = $("session-settings-status");
  const settingsPath = "/api/admin/session-config";
  if (admin === "true") {
    request(settingsPath).then(({ sessionHours, graceMinutes }) => {
      settings.elements.sessionHours.value = sessionHours;
      settings.elements.graceMinutes.value = graceMinutes;
      $("save-session-settings").disabled = false;
    }).catch((error) => showError(pageError, error.message));
  }
  action(settings, "submit", async () => {
    settingsStatus.hidden = true;
    await request(settingsPath, {
      sessionHours: settings.elements.sessionHours.valueAsNumber,
      graceMinutes: settings.elements.graceMinutes.valueAsNumber,
    }, "PUT");
    settingsStatus.textContent = "Session settings saved.";
    settingsStatus.hidden = false;
  });
  action(createUser, "submit", async () => {
    const setup = await request("/api/admin/users", Object.fromEntries(new FormData(createUser)));
    createUser.reset();
    openSetup(setup);
    await refreshUsers();
    await refreshGroups?.();
  });
  action($("enable-totp"), "click", async () => {
    openSetup(await request("/api/admin/totp", {}), "enable");
  });
  action(confirmForm, "submit", async () => {
    closeSetup.disabled = true;
    try {
      await request("/api/admin/totp/confirm", Object.fromEntries(new FormData(confirmForm)));
      setAuthenticatorState(true, setupMode === "reset" ? "Authenticator reset." : "Authenticator enabled.");
      dialog.close();
      $("reset-totp").focus();
    } finally {
      closeSetup.disabled = false;
    }
  }, setupError);
  closeSetup.addEventListener("click", () => dialog.close());
  dialog.addEventListener("cancel", (event) => {
    if (closeSetup.disabled) event.preventDefault();
  });
  dialog.addEventListener("close", () => {
    image.removeAttribute("src");
    key.textContent = "";
    confirmForm.reset();
    showError(setupError);
  });
  refreshUsers().catch((error) => showError(pageError, error.message));
}

const signOut = $("sign-out");
if (signOut) {
  action(signOut, "click", async () => {
    await pendingTheme?.catch(() => {});
    await request("/api/auth/logout", {});
    location.replace("/login");
  });
}

const auditDate = $("audit-date");
auditDate?.addEventListener("change", () => {
  location.search = new URLSearchParams({ date: auditDate.value }).toString();
});

window.addEventListener("pageshow", (event) => {
  if (event.persisted) location.reload();
});
