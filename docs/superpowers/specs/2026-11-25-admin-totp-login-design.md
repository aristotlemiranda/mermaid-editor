# Admin management and TOTP login

## Intent and requirements

Add an admin panel to Mermaid Code2Graph's existing local service. The initial administrator signs in with username `admin` and password `admin`. The administrator can create users and later enroll their own account in TOTP. Each user receives a unique, cryptographically random TOTP secret and an enrollment QR code for a generic authenticator application. Users sign in with their username and the current authenticator code, without a password.

Keep administrator configuration in `data/admin.json` and the user-to-secret mapping in `data/users.json`. Document initial setup and both JSON structures in the README. Honor `MERMAID_DATA_DIR` for all authentication files as well as diagrams.

## Existing application and constraints

The repository is on `feature/otp-simple-login`. Its Node HTTP service in `server/app.js` serves the built single HTML and disk-workspace API. It already validates Host and Origin, bounds JSON bodies, and keeps `data/` outside static serving. Workspace storage uses synchronous file operations and atomic replacements. There is currently no authentication.

Preserve diagram APIs and their response properties, existing disk files, rendering, exports, syntax manual, themes, and file workflows. Existing uncommitted changes to README, theme styling, and changelogs belong to the user and must remain intact. Do not commit, stage, push, deploy, or create another worktree.

## Approaches

The recommended approach is to extend the existing Node service with a small authentication store, server-served login/admin pages, and authenticated workspace access. It follows the existing filesystem design and requires no database or new server framework.

A separate authentication service would introduce another process and a second storage boundary without helping the requested local JSON setup. Browser-only authentication would leave disk APIs accessible and could expose TOTP secrets to ordinary users. Neither fits the requested behavior. The existing-service approach is the implementation recommendation; user approval of this document approves that approach.

## Storage and initial setup

On first service startup, create missing authentication files without overwriting existing files. Generate the administrator password hash from the requested initial password, using a random salt and Node's scrypt implementation. The password is not stored as plaintext.

`admin.json` has this structure:

```json
{
  "username": "admin",
  "passwordHash": "scrypt:<salt in hex>:<derived hash in hex>",
  "totpSecret": null,
  "lastUsedTimeStep": null
}
```

`users.json` starts as `{ "users": [] }`. A created account has this structure:

```json
{
  "users": [
    {
      "username": "alice",
      "totpSecret": "<random Base32 secret>",
      "lastUsedTimeStep": null
    }
  ]
}
```

`lastUsedTimeStep` records the last successfully consumed TOTP time step to prevent code reuse, including after a service restart. Reject invalid usernames and duplicates, including an administrator-name collision. Use a bounded, documented username format rather than treating names as paths. Write authentication files atomically with owner-only file permissions. Malformed existing authentication files cause a safe error; never silently reset accounts. Authentication files remain ignored by Git under the existing `data/` rule. README examples contain placeholders rather than real secrets.

Before administrator enrollment, `admin.json` has null TOTP fields. Once confirmed, `totpSecret` holds the administrator's own Base32 secret, and `lastUsedTimeStep` records consumed administrator codes. Older manually configured admin files that omit both TOTP fields can be treated as not enrolled.

## TOTP and QR enrollment

Use a maintained TOTP library and QR library rather than an external QR service. Generate a separate random secret of at least 160 bits for every user. Use the broadly supported TOTP defaults: SHA-1, six digits, a 30-second interval, and a one-step allowance on either side for clock skew. Treat submitted codes as six-character digit strings so leading zeros are preserved.

Generate a standard `otpauth://totp/` provisioning URI with issuer `Mermaid Code2Graph`, a correctly encoded username label, and the same parameters used for verification. Render its QR code locally. After creating a user, show the administrator the QR code, username, manual setup key, and concise scanning instructions. The authenticated admin user list can reopen enrollment for an existing account. Ordinary users and unauthenticated clients cannot read secrets or enrollment information. No OTP, secret, provisioning URI, password, or session token is logged.

### Administrator enrollment

The admin panel shows the administrator's enrollment status and an **Enable authenticator** action. An authenticated administrator can generate their own setup QR and manual key, then enter a current code to confirm enrollment. Until confirmation succeeds, password login remains available and the active administrator JSON is unchanged. Bind the pending secret to the authenticated admin session, expire it after ten minutes, and discard it on logout or service restart. Do not replace an already enabled secret through this initial-enrollment flow.

On successful confirmation, persist the administrator's secret and consumed time step atomically. The administrator then signs in using username plus TOTP, through either the user login page or the admin login page, with the resulting session retaining the admin role. Disable password-only login after activation. Replacing the bootstrap password with TOTP is the proposed interpretation of the user's request, consistent with their passwordless user-login requirement; retaining password-only access would allow `admin` / `admin` to bypass the enrollment. Keep the current authenticated session usable so confirmation does not immediately lock the administrator out. Document manual local-file recovery if the authenticator is lost; do not expose a public reset endpoint.

## Authentication and HTTP boundaries

Serve user login at `/login`, administrator login at `/admin/login`, and the admin panel at `/admin`. Successful user login opens the existing editor. Successful admin login opens the admin panel, with a link to the editor. Add account/sign-out controls to the service-backed editor header without adding authentication requirements to the standalone `file://` build.

Add JSON endpoints for user login, administrator login, current session, logout, admin-only user listing/creation, admin-only user enrollment retrieval, and administrator TOTP setup/confirmation. Preserve the existing `{ error, code }` error shape. Enforce authentication on every existing workspace API; enforce the administrator role on every admin API. Serving `/` or `/index.html` without a session redirects to user login. An ordinary user cannot access the admin panel by entering its URL directly. The admin login page requests a password before enrollment and an authenticator code afterward, without exposing any secret.

Use random, server-managed sessions in HttpOnly, SameSite=Strict cookies. A successful sign-in replaces the account's previous session across browsers, for users and the administrator alike. Compare the cookie hash with the current record in the account JSON. Default to 12 hours of access and 30 minutes of grace. Ask for confirmation at the access deadline. A matching cookie can renew during grace, and after grace the user must sign in again. Logout and service restart end the session. Store both settings in `data/session-config.json` and allow changes through the admin panel. Session and login responses use `Cache-Control: no-store`. Preserve Host/Origin protections for the existing API and apply them to new endpoints. Apply bounded login-attempt throttling and return the same login failure for unknown usernames and incorrect credentials. Verify and persist consumption of a TOTP code before establishing a session.

An administrator can remove a regular user after confirmation. Removal deletes the entry from `users.json` and revokes any active session. The administrator's account and the shared diagram folders are outside this action. Secret rotation, online recovery, additional roles, per-user diagram folders, public hosting, and deployment are outside the feature scope.

## Per-user theme preferences

Each user record in `data/users.json` can hold a `preferences` object. The administrator's record in `data/admin.json` uses the same fields. Store the overall Page theme under `pageTheme` and the preview's Diagram theme under `previewTheme`.

```json
{
  "preferences": {
    "pageTheme": "ocean",
    "previewTheme": "dark"
  }
}
```

Load the saved themes at sign-in and persist changes for the signed-in user. Validate each selection independently against the existing theme options. For users without saved preferences, use Studio for both. Keep the standalone HTML's browser-local preferences. Send only the theme fields through the preferences API so the TOTP secret stays server-side.

## Documentation and verification

Update README with bootstrap credentials, both JSON schemas, password-hash setup/reset instructions, user creation, QR enrollment/manual setup, administrator enrollment and local-file recovery, username-and-code login, session behavior, and the distinction between service authentication and standalone offline use. Add `docs/admin-totp-login-changelog.md` with an Unreleased section.

Use focused Node tests for bootstrap without overwrite, JSON persistence, distinct random secrets, standard TOTP vectors, expiry/skew/leading zeros, replay rejection, admin credentials, session expiry/logout, role checks, throttling, and inaccessible data files. Cover administrator setup remaining inactive before confirmation, wrong/expired setup codes, activation surviving restart, administrator OTP login preserving its role, rejection of password-only login after activation, and protection of enrollment endpoints. Update existing API tests to authenticate before exercising their current contracts. Browser tests should create a user through the admin UI, verify the generated QR content, sign in with that user's TOTP, confirm editor access, reject admin access for that user, and verify sign-out. Exercise administrator TOTP enrollment and subsequent OTP login, and cover narrow-screen login/admin layouts.

Run the existing build and test commands with the project's required Node 22.12 or newer. Tests must use OS temporary data directories and never the project's real accounts or diagrams. Existing service browser tests should obtain an authenticated session without weakening application authentication; standalone browser tests retain their original behavior. Report any browser or build prerequisites that prevent verification.
