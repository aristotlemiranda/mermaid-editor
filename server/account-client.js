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
  const dialog = $("setup-dialog");
  const confirmForm = $("confirm-setup");
  const setupError = $("setup-error");
  const image = dialog.querySelector("img");
  const key = dialog.querySelector("code");
  const removeDialog = $("remove-user-dialog");
  const removeName = $("remove-user-name");
  const removeError = $("remove-user-error");
  const cancelRemove = $("cancel-remove-user");
  const confirmRemove = $("confirm-remove-user");

  function openSetup({ username, secret, qr }, admin = false) {
    $("setup-title").textContent = `Authenticator setup for ${username}`;
    image.src = qr;
    key.textContent = secret;
    confirmForm.hidden = !admin;
    dialog.showModal();
  }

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
      controls.append(button, remove);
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
    } finally {
      cancelRemove.disabled = false;
    }
  }, removeError);

  const createUser = $("create-user");
  const settings = $("session-settings");
  const settingsStatus = $("session-settings-status");
  const settingsPath = "/api/admin/session-config";
  request(settingsPath).then(({ sessionHours, graceMinutes }) => {
    settings.elements.sessionHours.value = sessionHours;
    settings.elements.graceMinutes.value = graceMinutes;
    $("save-session-settings").disabled = false;
  }).catch((error) => showError(pageError, error.message));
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
  });
  action($("enable-totp"), "click", async () => {
    openSetup(await request("/api/admin/totp", {}), true);
  });
  action(confirmForm, "submit", async () => {
    await request("/api/admin/totp/confirm", Object.fromEntries(new FormData(confirmForm)));
    $("admin-status").textContent = "Authenticator enabled.";
    $("enable-totp").hidden = true;
    dialog.close();
  }, setupError);
  $("close-setup").addEventListener("click", () => dialog.close());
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
