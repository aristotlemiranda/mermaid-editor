(() => {
  const { expiresIn, renewFor, signIn, resume } = document.currentScript.dataset;
  const dialog = document.createElement("dialog");
  dialog.className = "setup";
  dialog.setAttribute("aria-labelledby", "session-prompt-title");
  dialog.innerHTML = `
    <h2 id="session-prompt-title">Are you still there?</h2>
    <p>Your session is paused. Confirm to continue working.</p>
    <p data-session-error role="alert" hidden></p>
    <button type="button" class="button primary" data-session-renew>Yes, keep me signed in</button>
    <button type="button" class="button secondary" data-session-logout>Sign out</button>
  `;
  document.body.append(dialog);
  const renew = dialog.querySelector("[data-session-renew]");
  const logout = dialog.querySelector("[data-session-logout]");
  const error = dialog.querySelector("[data-session-error]");
  let expiresAt;
  let renewUntil;
  let timer;
  let checking = false;

  function goToSignIn(expired) {
    clearTimeout(timer);
    if (dialog.open) dialog.close();
    window.dispatchEvent(new Event("workspace-session-ending"));
    location.replace(expired ? `${signIn}?reason=session-expired` : signIn);
  }

  async function check() {
    clearTimeout(timer);
    if (document.visibilityState === "hidden") return;
    const now = Date.now();
    if (now >= expiresAt && !dialog.open || now >= renewUntil) {
      if (checking) return;
      checking = true;
      try {
        const response = await fetch("/api/auth/session/window", { cache: "no-store" });
        if (response.status === 401) {
          goToSignIn(true);
          return;
        }
        if (!response.ok) throw new Error();
        const state = await response.json();
        if (state.expiresIn > 0) {
          if (dialog.open) dialog.close();
          schedule(state.expiresIn, state.renewFor);
          return;
        }
        if (!dialog.open) dialog.showModal();
        renewUntil = Date.now() + state.renewFor;
      } catch {
        if (now >= renewUntil) {
          goToSignIn(true);
          return;
        }
        if (!dialog.open) dialog.showModal();
      } finally {
        checking = false;
      }
    }
    const deadline = dialog.open ? renewUntil : expiresAt;
    timer = setTimeout(check, Math.min(Math.max(1, deadline - Date.now()), 2_147_483_647));
  }

  function schedule(activeMs, renewableMs) {
    const now = Date.now();
    expiresAt = now + activeMs;
    renewUntil = now + renewableMs;
    check();
  }

  function post(path) {
    return fetch(path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{}",
    });
  }

  renew.addEventListener("click", async () => {
    renew.disabled = true;
    logout.disabled = true;
    error.hidden = true;
    try {
      const response = await post("/api/auth/session/renew");
      if (response.status === 401) {
        goToSignIn(true);
        return;
      }
      const state = await response.json();
      if (!response.ok && state.code !== "SESSION_NOT_DUE") throw new Error();
      if (resume) {
        location.replace(resume);
        return;
      }
      dialog.close();
      schedule(state.expiresIn, state.renewFor);
    } catch {
      error.textContent = "Could not renew the session. Try again.";
      error.hidden = false;
    } finally {
      renew.disabled = false;
      logout.disabled = false;
    }
  });

  logout.addEventListener("click", async () => {
    renew.disabled = true;
    logout.disabled = true;
    try {
      if (!(await post("/api/auth/logout")).ok) throw new Error();
      goToSignIn(false);
    } catch {
      error.textContent = "Could not sign out. Try again.";
      error.hidden = false;
      renew.disabled = false;
      logout.disabled = false;
    }
  });
  dialog.addEventListener("cancel", (event) => event.preventDefault());
  document.addEventListener("visibilitychange", check);
  schedule(Number(expiresIn), Number(renewFor));
})();
