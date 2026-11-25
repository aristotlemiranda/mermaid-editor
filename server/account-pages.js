import { readFileSync } from "node:fs";
import { productName } from "../shared/product.js";

const brandIcon = `data:image/png;base64,${readFileSync(
  new URL("../shared/mermaid-code2graph.png", import.meta.url),
).toString("base64")}`;
const otpInput = `<label>Authenticator code
  <input name="otp" type="text" inputmode="numeric" autocomplete="one-time-code"
    pattern="[0-9]{6}" minlength="6" maxlength="6" required />
</label>`;

function page(title, content, wide = false) {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${title} · ${productName}</title>
  <link rel="icon" href="${brandIcon}">
  <style>
    * { box-sizing: border-box; }
    [hidden] { display: none !important; }
    body { margin: 0; background: #f7f8fb; color: #282733; font: 1rem/1.5 system-ui, sans-serif; }
    header { background: white; border-bottom: 1px solid #e7e7ef; }
    nav { max-width: 60rem; margin: auto; padding: .75rem 1rem; display: flex;
      align-items: center; justify-content: space-between; gap: .75rem; flex-wrap: wrap; }
    .brand { display: inline-flex; align-items: center; gap: .5rem; font-weight: 750;
      color: inherit; text-decoration: none; font-size: 1.125rem; }
    .brand-light { font-weight: 400; }
    .brand-light strong { font-weight: 800; }
    .brand-digit { color: #6545c5; }
    .actions { display: flex; align-items: center; gap: 1rem; }
    main { width: min(100% - 2rem, 27rem); margin: 2rem auto; }
    main.wide { width: min(100% - 2rem, 60rem); }
    h1 { margin: 0 0 .5rem; font-size: 1.8rem; line-height: 1.2; }
    h2 { margin: 0 0 .5rem; font-size: 1.2rem; }
    p { margin: .5rem 0 1rem; }
    .panel { background: white; border: 1px solid #e1e0ea; border-radius: .75rem;
      padding: clamp(1rem, 3vw, 1.5rem); margin: 1rem 0; }
    .grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1rem; }
    .grid .panel { margin: 0; }
    form { display: grid; gap: .875rem; }
    label { display: grid; gap: .25rem; font-weight: 550; }
    input, button { font: inherit; padding: .55rem .75rem; border: 1px solid #b8b5c5; border-radius: .45rem; }
    input { width: 100%; }
    button { width: fit-content; cursor: pointer; background: #fff; color: inherit; }
    button.primary { background: #6545c5; border-color: #6545c5; color: white; }
    button.danger { background: #a12940; border-color: #a12940; color: white; }
    button:disabled { opacity: .55; cursor: wait; }
    a { color: #5636b0; }
    :focus-visible { outline: 3px solid #7758cc; outline-offset: 3px; }
    [role="alert"] { color: #a12940; }
    #user-list { margin: 0; padding: 0; list-style: none; }
    #user-list li { display: flex; align-items: center; justify-content: space-between;
      gap: .75rem; padding: .5rem 0; border-bottom: 1px solid #e7e7ef; overflow-wrap: anywhere; }
    .user-actions { display: flex; justify-content: flex-end; flex-wrap: wrap; gap: .5rem; }
    .setup { border: 1px solid #e1e0ea; border-radius: .75rem; width: min(100% - 2rem, 26rem);
      max-height: calc(100% - 2rem); overflow: auto; padding: 1.25rem; color: inherit; }
    .setup::backdrop { background: #28273366; }
    .setup img { display: block; width: 220px; max-width: 100%; height: auto; margin: 0 auto .75rem; }
    .setup code { display: block; background: #f2edf9; padding: .65rem; overflow-wrap: anywhere; user-select: all; }
    .setup form { margin-bottom: .75rem; }
    @media (max-width: 640px) { .grid { grid-template-columns: minmax(0, 1fr); } }
  </style>
  <script type="module" src="/account-client.js"></script>
</head>
<body>
  <header><nav>
    <a class="brand" href="/" aria-label="${productName}">
      <img src="${brandIcon}" alt="" width="44" height="44">
      <span>Mermaid <span class="brand-light"><strong>C</strong>ode<strong class="brand-digit">2</strong><strong>G</strong>raph</span></span>
    </a>
    ${wide ? `<div class="actions"><a href="/">Open editor</a><button id="sign-out" type="button">Sign out</button></div>` : ""}
  </nav></header>
  <main${wide ? ' class="wide"' : ""}>${content}</main>
</body>
</html>`;
}

export function loginPage(admin, enrolled, expired = false) {
  const title = admin ? "Administrator sign-in" : "Sign in";
  const usePassword = admin && !enrolled;
  return page(title, `
    <section class="panel">
      <h1>${title}</h1>
      ${expired ? '<p role="status">Session expired. Sign in again.</p>' : ""}
      <p>${usePassword ? "Use your administrator password to sign in." : "Enter the current code from your authenticator app."}</p>
      <form id="login-form" data-admin="${admin}">
        <label>Username <input name="username" autocomplete="username" maxlength="40" required /></label>
        ${usePassword ? '<label>Password <input name="password" type="password" autocomplete="current-password" maxlength="256" required /></label>' : otpInput}
        <button type="submit" class="primary">Sign in</button>
      </form>
      <p id="page-error" role="alert" hidden></p>
    </section>
    <a href="${admin ? "/login" : "/admin/login"}">${admin ? "User sign-in" : "Administrator sign-in"}</a>
  `);
}

export function adminPage(enrolled) {
  return page("Admin panel", `
    <h1>Admin panel</h1>
    <p id="page-error" role="alert" hidden></p>
    <section class="panel">
      <h2>Administrator authenticator</h2>
      <p id="admin-status" role="status">${enrolled ? "Authenticator enabled." : "Set up an authenticator to replace password sign-in."}</p>
      <button type="button" id="enable-totp"${enrolled ? " hidden" : ""}>Enable authenticator</button>
    </section>
    <section class="panel">
      <h2>Session settings</h2>
      <p>Changes apply to new sign-ins and renewed sessions.</p>
      <form id="session-settings">
        <label>Session duration (hours) <input name="sessionHours" type="number" min="0" step="any" required /></label>
        <label>Grace period (minutes) <input name="graceMinutes" type="number" min="1" step="1" required /></label>
        <button type="submit" id="save-session-settings" class="primary" disabled>Save session settings</button>
        <p id="session-settings-status" role="status" hidden></p>
      </form>
    </section>
    <div class="grid">
      <section class="panel">
        <h2>Create a user</h2>
        <form id="create-user">
          <label>New username <input name="username" autocomplete="off" maxlength="40" required /></label>
          <button type="submit" class="primary">Create user</button>
        </form>
      </section>
      <section class="panel">
        <h2>Users</h2>
        <p id="user-list-status" role="status">Loading users…</p>
        <ul id="user-list"></ul>
      </section>
    </div>
    <dialog id="setup-dialog" class="setup" aria-labelledby="setup-title">
      <h2 id="setup-title">Authenticator setup</h2>
      <p>Scan this code with your authenticator app. Use the setup key for manual entry.</p>
      <img alt="Authenticator setup QR code" width="220" height="220" />
      <p>Setup key <code data-testid="setup-key"></code></p>
      <form id="confirm-setup" hidden>
        ${otpInput}
        <button type="submit" class="primary">Confirm setup</button>
      </form>
      <p id="setup-error" role="alert" hidden></p>
      <button type="button" id="close-setup">Close setup</button>
    </dialog>
    <dialog id="remove-user-dialog" class="setup" aria-labelledby="remove-user-title">
      <h2 id="remove-user-title">Remove user?</h2>
      <p>Removing <strong id="remove-user-name"></strong> ends their session and blocks future sign-ins.</p>
      <p id="remove-user-error" role="alert" hidden></p>
      <div class="user-actions">
        <button type="button" id="cancel-remove-user" autofocus>Cancel</button>
        <button type="button" id="confirm-remove-user" class="danger">Remove user</button>
      </div>
    </dialog>
  `, true);
}
