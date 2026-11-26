# Mermaid Code2Graph

A standalone Mermaid code editor with live diagram previews and PNG, JPG, PDF, and SVG downloads.

The [app icon](docs/branding/mermaid-graph-icon.png) shows a seafoam mermaid whose tail branches into a circle and a diamond, two shapes used in diagrams.

## Start with Drafts and Saved folders

With Node.js 22.12 or later, run these commands from the project directory:

```sh
npm ci
npm run build
npm run start
```

Open **http://127.0.0.1:5173**. By default the service listens only on your computer and works without internet after setup. It asks you to sign in before opening the editor or accessing the disk workspace:

```text
data/
  admin.json administrator account and authenticator state
  users.json user accounts and authenticator secrets
  session-config.json session duration and grace period
  audit-YYYY-MM-DD.json daily activity logs by Singapore date
  drafts/    working .mmd copies and their .json metadata
  saved/     saved, human-named .mmd files
```

Select a file in **Saved** to work on a copy in **Drafts**. Editing and autosave update that draft; the original saved file stays unchanged. **Save** overwrites the original, or asks for a name for a new diagram. **Save As** writes a differently named file and keeps the original. A successful save removes the working draft source and metadata. Failed saves and filename conflicts keep your draft and editor contents.

After saving, the workpad shows the clean saved file. Its next edit creates a new draft. Reopening a saved file with an existing draft resumes that draft. Reloading the app resumes this browser's last active document when it still exists. Use **New diagram** to start another file, or refresh the folder list after adding `.mmd` files to `data/saved` outside the app.

Each sidebar folder shows up to five files and its total count. **Show more** opens a larger file picker on the corresponding **Drafts** or **Saved** tab. Search filters the whole folder, with 25 matches per page and Previous/Next controls. Saved files are sorted by filename; drafts show the most recently edited first. Saved-file search matches filenames; draft search matches titles and original filenames. Searches ignore case and run locally. Selecting a file closes the picker and opens it in the editor. Listings load only filenames and metadata; diagram code is loaded when opened.

Use the sidebar's **left chevron** to collapse the file folders into a slim IDE-style rail on the left. Click the rail's **folder icon** to reopen them. Drag the divider between Code and Preview to adjust their widths; the focused divider also accepts Left/Right arrow keys and Home/End. The browser remembers the width ratio and sidebar preference when local storage is available. Narrow screens stack the editor and preview and initially hide the sidebar.

The local data folders include 60 saved **Demo** diagrams and 30 **Demo** drafts for testing the file browser. Fifteen drafts are edited copies of saved demos, so you can try Save and Save As. Search for `Demo`, `Flowchart`, `Timeline`, or `Payment` to explore the samples. Existing diagram files are preserved.

If an original file changes on disk after a draft was opened, Save refuses to overwrite those changes. Use Save As to preserve both versions. Do not edit or delete a draft's metadata file; keep the `.mmd` and `.json` pair together. The `data` directory is ignored by Git.

The server defaults to port 5173; `npm run start -- --port 5175` selects another port. Set `MERMAID_DATA_DIR` to a separate directory before starting if you want another storage location. Stop the service with **Ctrl+C**. If an earlier Vite process is still running on the port, stop it and run the updated command again.

For access over a private network, start the service with `npm run start -- --host auto --https`. It prints the current IPv4 URLs for your computer's network interfaces. Open the URL for the network that can reach your computer.

HTTPS requires `openssl` on your `PATH`. On first use, the service creates a local certificate authority under the workspace data directory. Trust its public certificate, `tls/ca/mermaid-ca.pem`, once on each client. The service reissues the server certificate under the same authority a few seconds after an IP change and prints the updated URLs. Keep the authority's private key on the server.

## Administrator and user setup

1. Open [Administrator sign-in](http://127.0.0.1:5173/admin/login) and use `admin` for both the username and password on a fresh setup.
2. Enter a username and select **Create user**. The panel displays that person's setup QR and manual key. Scan it in an authenticator that supports TOTP, such as Google Authenticator, Microsoft Authenticator, or Authy. For manual entry, choose a time-based account with six digits and a 30-second period. Use **Show setup QR** to reopen enrollment details for an existing user.
3. The user opens [Sign in](http://127.0.0.1:5173/login) and enters their username and the current six-digit code. Their account does not have a password. Usernames are case-insensitive and are stored in lowercase. Use 1 to 40 letters, digits, dots, underscores, or hyphens, starting with a letter or digit.
4. To enroll the administrator, select **Enable authenticator** in the **Admin Console**. Scan the administrator's own QR and confirm a current code within ten minutes. Once enabled, administrator sign-in uses the username and authenticator code. If signing out immediately after confirmation, wait for a new code before signing in.

The **Administrator authenticator** section in the **Admin Console** also offers these actions while signed in:

- **Change administrator password** replaces the current password, including the initial `admin` password. Enter the current password and choose a new one of 12 to 256 characters. With the authenticator enabled, the password is used to confirm changes in the console.
- **Reset authenticator** requires the current administrator password and generates a new QR and setup key. Confirm a code from the new key within ten minutes to replace the old one. The current authenticator keeps working until confirmation.
- **Disable authenticator** requires the current administrator password and restores password sign-in using that password.

To remove a user, select **Remove** beside their name and confirm. This deletes their account from `users.json` and ends their session. The shared Drafts and Saved folders remain available to other users. If you create the same username again, the user must scan their new authenticator QR.

The QR code and manual key grant access to the account. Share them privately with the intended user. Signed-in users share the Drafts and Saved folders. Each account has one active session. Signing in from a second browser ends the first browser's session. For TOTP sign-in, wait for a fresh code if the current one was already used.

### User groups

In **Admin Console → User groups**, select **New group** or choose an existing group. Check the permissions to grant, then select users and use **>>** to move them from **Available users** to **Group members**. Use **<<** to move members back. You can also drag individual users between the lists. Select **Save group** to apply changes.

The available permissions control draft deletion, saved-file deletion, audit viewing, user creation, and user deletion.

Users receive the combined permissions of their groups. **Default access** initially grants draft deletion to existing and new users. The administrator can edit its permissions and membership. A delegated creator can enroll a new account in **Default access** when they hold all of its permissions. Otherwise the new account starts without a group. Permission changes apply to subsequent requests for signed-in users. Reload the editor to refresh the available controls.

Users with deletion permission see **Delete** beside the relevant files in the sidebar and file browser. Deleting a draft keeps its saved source. Deleting a saved file keeps any working draft, which can be saved under a new name.

### Session duration and renewal

The defaults are 12 hours of access followed by a 30-minute grace period. The app asks **Are you still there?** when the access interval ends. During grace, workspace requests are paused. Select **Yes, keep me signed in** to renew using the same browser cookie. After grace, the app shows **Session expired** and asks you to sign in again. Signing out or stopping the service also ends the session.

Change both intervals under **Session settings** in the **Admin Console**. Changes apply to new sign-ins and renewals. The service creates the following file at `data/session-config.json`, or under `MERMAID_DATA_DIR` when set:

```json
{
  "sessionHours": 12,
  "graceMinutes": 30
}
```

The duration supports fractional hours of at least one minute. The grace period uses whole minutes. Stop the service before editing this file manually, then restart to load the settings.

An account's `session` field holds the cookie's SHA-256 hash as `tokenHash`, the access deadline as `expiresAt`, and the end of grace as `renewUntil`. Both deadlines are Unix timestamps in milliseconds. The service compares the browser cookie's hash with the account JSON on authenticated requests. A new sign-in replaces the previous record, and signing out sets it to `null`.

### First start and missing setup files

`npm run start` creates the data directory, the Drafts and Saved folders, and any missing setup files. It checks each file separately on every start, so existing accounts and settings are kept. A missing `admin.json` gets the default `admin` account, a missing `users.json` starts with an empty user list, and a missing `session-config.json` gets the default session settings. Set `MERMAID_DATA_DIR` to initialize a different directory.

### `data/admin.json`

The initial administrator file has this shape:

```json
{
  "username": "admin",
  "passwordHash": "scrypt:<32 hex characters for the salt>:<128 hex characters for the hash>",
  "totpSecret": null,
  "lastUsedTimeStep": null
}
```

`passwordHash` contains a salted scrypt hash. After enrollment, `totpSecret` contains the administrator's Base32 key and `lastUsedTimeStep` records the most recent accepted code's 30-second time step. For a manual setup or recovery, stop the service and generate a new password hash from the project directory. For example, in zsh:

```zsh
read -rs 'mermaid_admin_password?New administrator password: '
printf '\n'
printf '%s' "$mermaid_admin_password" | node --input-type=module -e '
  import { readFileSync } from "node:fs";
  import { hashAdminPassword } from "./server/accounts.js";
  const password = readFileSync(0, "utf8");
  if (!password || password.length > 256) throw new Error("Enter a password of 1 to 256 characters.");
  console.log(hashAdminPassword(password));
'
unset mermaid_admin_password
```

Put the output in `passwordHash`. If recovering from a lost administrator authenticator, set both `totpSecret` and `lastUsedTimeStep` to `null` in the same edit, then restart and enroll again. Keep the files accessible only to the local service account (`chmod 600 data/admin.json data/users.json` on macOS or Linux).

### `data/users.json`

The service starts with `{ "users": [] }`. A user who has selected both themes has a record like this:

```json
{
  "users": [
    {
      "username": "alice",
      "totpSecret": "<32 Base32 characters generated by the service>",
      "lastUsedTimeStep": null,
      "preferences": {
        "pageTheme": "ocean",
        "previewTheme": "dark"
      }
    }
  ]
}
```

The service generates this key locally and updates `lastUsedTimeStep` after each successful sign-in so the same code cannot be reused, including across restarts. Keep this file private. Run one service per data directory and stop it before editing the account files. The default `data/` directory is ignored by Git.

`preferences` is optional. The administrator uses the same fields under `preferences` in `admin.json`. Each theme defaults to Studio until the signed-in account chooses a value.

### Audit logs

Open **Audit logs** in the **Admin Console** and choose a Singapore date. The screen loads that day's activity automatically, newest first. The log shows successful sign-ins and sign-outs, draft and file changes, and administrator changes to user accounts, authenticator setup, and session settings. Actions identify the actor and affected file, draft, or account. Session settings changes show both the previous and new duration and grace period.

The first event of a Singapore day creates `audit-YYYY-MM-DD.json` in the active data directory. Dates and times on the audit screen use Singapore time (SGT). The JSON files keep ISO timestamps in UTC and store activity metadata without diagram contents or credentials. The screen also includes events from an existing `audit.json` on their Singapore dates. Keep all audit files when moving or backing up a workspace.

## Open without a service

Double-click **`dist/index.html`** to open it in a modern browser. On macOS you can also run:

```sh
open dist/index.html
```

That HTML file contains the renderer, editor, manual, styles, and export libraries. Copy it to another computer, rename it, or keep it on a USB drive. Rendering, the manual, Clear/undo, and PNG/JPG/PDF/SVG downloads need no internet, Node.js, server, or account. Actual disk-folder management requires the local service above; Safari cannot write arbitrary folders from a standalone file. Save actions are disabled in this mode, and the existing source import/export remains available.

## Use it

1. Type or paste Mermaid code into the left editor, choose an example, or open a `.mmd` file with the file icon.
2. The preview updates automatically. Disable **Live preview** to render manually with **Render** or **Ctrl/Cmd + Enter**.
3. Choose a theme; zoom, fit, or expand the preview as needed.
4. Select **Download diagram**, choose **PNG**, **JPG**, **PDF**, or **SVG**, set a filename and image quality where applicable, then download.

Click the profile icon or your username in the header to open the **User Profile** pane. Choose **Page theme** there in the editor, Admin Console, or Audit logs. **Studio** uses lavender, **Ocean** uses cool blues, **Forest** uses greens, **Sand** uses warm paper and copper, **Midnight** uses dark blue and violet, and **Darcula** uses charcoal and amber. The **Diagram theme** menu in Preview controls diagram colors separately. The local service saves both selections to your account. The standalone HTML remembers themes in browser storage when available. When signed in, use **Sign out** in the profile pane.

The preview grid uses larger, higher-contrast dots in light and dark diagram themes. The grid button beside the zoom controls hides or shows it.

PNG can have a transparent background. Other images use the diagram theme's background. PDF places the complete diagram on one A4 page, preserving its proportions. The preview grid and zoom controls are excluded from downloads.

SVG preserves scalable vector shapes, text, and embedded styles. It supports transparency and does not use a raster resolution setting. Use the **View SVG code** (`</>`) control in Preview to inspect or copy the generated XML, or download exactly that markup as an `.svg` file. Long lines wrap in the viewer without changing the copied or downloaded markup. Keep the `.mmd` source too; SVG is the rendered picture rather than the original Mermaid declarations.

The quick guide also has **Save Mermaid source (.mmd)**. Use it to keep editable copies. Undo/redo and editor search use the standard keyboard shortcuts.

Use **Clear** in the code toolbar to empty the source and preview. **Ctrl/Cmd + Z** restores the cleared code.

## Offline syntax manual

Select **Syntax manual** in the header to open the complete Mermaid syntax reference. It covers all 36 bundled diagram families, all five C4 views, 53 flowchart shape identifiers, diagram-specific keywords, arrow forms, attributes, configuration, common syntax mistakes, and complete examples.

Search and chapter navigation work locally. Use **Copy example** to copy source, or **Save manual (.md)** to keep the full reference separately. The manual is also available at `docs/mermaid-diagram-guide.md`; its editable source chapters are in `docs/manual/`.

The complete manual is embedded in `dist/index.html`. It does not fetch documentation, images, or scripts from the internet. Optional author references are displayed as plain text, and reading the guide never requires opening those URLs. The build assembles the chapters locally before bundling the application.

## Offline behavior and limits

- Diagrams are rendered and exported on your device. No analytics, external APIs, CDN scripts, or external fonts are used. Disk-folder operations use only the same-origin local service.
- External images, fonts, and connections are blocked by the document's content security policy. Diagrams requiring remote assets need those assets replaced with local text or built-in shapes.
- The local service saves working files to the Drafts folder. The editor also keeps a browser backup when storage is available; that backup is separate from a saved disk file. File-based browser storage varies by browser and can be lost when moving the HTML file or clearing data.
- Invalid, empty, or pending code disables downloads so the app cannot export a previous version by mistake.
- Source is limited to 50,000 characters and diagrams to 1,000 edges. Export dimensions are capped at 8,192 pixels per side and 16 megapixels in total. Very large diagrams are scaled down.
- PDF contains a high-resolution diagram image on one page; it does not provide editable vector objects or automatic multipage tiling.
- Mermaid 12.3.0 has an upstream WebKit text-measurement issue for Event Modeling data fields. The manual documents the limitation and provides an example without those fields that works in both tested engines.
- Browser checks cover Google Chrome and Playwright WebKit, including the standalone file offline and the local service. The installed Safari application and Firefox are not automated by this suite.

## Develop or rebuild

Requires Node.js **22.12 or later**. Initial dependency installation requires internet; the built application does not.

```sh
npm ci
npm run build
npm test
```

`npm run build` assembles the manual and produces the self-contained `dist/index.html`. Tests require Google Chrome and the Playwright WebKit browser (`node node_modules/@playwright/test/cli.js install webkit` installs the test browser during development). `npm test` runs filesystem/API tests, checks the standalone file with networking disabled, and starts an isolated local service on port 5174 with a separate OS temporary data directory. Tests never use the project's real diagram folders.

After source changes, build again and refresh the browser. The service reads the built HTML on each request. `npm run dev` is an optional Vite preview for UI development; use the Node service for disk-folder features. No test browser is needed to use the app.

### Build a portable release

Install the build dependencies, then select a target and the data folder to create inside the app:

```sh
npm ci
npm run build:bundle -- --target all --data-dir workspace/data
npm run build:bundle -- --target darwin-arm64 --data-dir data
npm run build:bundle -- --target win-x64 --data-dir data
```

Archives are written to `release/`. The target defaults to the build machine. Use `win-x64`, `win-arm64`, `darwin-x64`, `darwin-arm64`, `linux-x64`, or `linux-arm64` to build one archive. Build `all` on macOS or Linux. Windows can build the Windows targets. The build uses `tar`, downloads and checks the bundled Node.js runtime, and also needs `zip`, `unzip`, and `xz` when cross-building on Linux. Linux releases target glibc-based distributions.

Extract the complete app to a writable folder on a filesystem that supports hard links, such as NTFS, APFS, or ext4. Run the launcher **inside `workspace/data/`** (or inside `data/` if you omit `--data-dir`):

| Platform | Launcher |
| --- | --- |
| Windows | `Start.cmd` |
| macOS | `Start.command` |
| Linux | `./start.sh` |

Open **http://127.0.0.1:5173**. The launcher uses the supplied Node.js runtime and stores the workspace beside the launcher. You can stop the service and move the entire app folder with its data. To upgrade or migrate an existing workspace, preserve the contents of the selected data folder and use the new archive's launcher. A fresh archive includes only the launcher in that folder. It creates the data files on first use.

To use a different port, pass `--port` to the launcher in a terminal. For example, run `./Start.command --port 5180` on macOS and open **http://127.0.0.1:5180**.

Pass `--host auto` to the launcher to enable network access and print the current IPv4 URLs. Add `--https` to issue certificates with the local authority in the data directory. The system needs `openssl` on its `PATH` for HTTPS.

On macOS, run the following from the folder containing `Start.command`.

```sh
./Start.command --host auto --https
```

From the extracted bundle root, run `./data/Start.command --host auto --https` or `./workspace/data/Start.command --host auto --https`, depending on the `--data-dir` used to build the bundle. Open the HTTPS URL printed in the terminal.

Source files:

- `src/main.js`: editor, rendering, local draft, preview, and controls.
- `src/export.js`: image/PDF generation and downloads.
- `src/examples.js`: bundled Mermaid examples.
- `src/manual.js`: embedded syntax reference, local search, navigation, and copying.
- `src/documents.js`: disk-backed drafts, saved-file navigation, autosave, and Save/Save As.
- `src/layout.js`: draggable panes and collapsible file folders with remembered preferences.
- `src/appearance.js` and `shared/page-themes.css`: the page-theme control, shared palettes, and remembered selection.
- `server.mjs` and `server/`: local HTTP service and validated filesystem operations.
- `server/accounts.js`, `server/auth.js`, and `server/account-*.js`: account storage, TOTP enrollment, sessions, and account pages.
- `src/style.css` and `index.html`: responsive interface.
- `tests/offline.spec.js`: actual offline browser and file-download checks.
- `tests/service.spec.js`: local-service rendering and centered workpad dimensions.
- `tests/manual.spec.js`: offline manual, complete family coverage, and example rendering.
- `tests/workspace.spec.js`: file-workflow browser tests with physical disk checks.
- `tests/layout.spec.js`: pane resizing and sidebar preference checks.
- `tests/appearance.spec.js`: all six page themes, diagram independence, preference recovery, and narrow-screen checks.
- `tests/svg.spec.js`: SVG downloads, markup, background, and narrow-screen controls.
- `tests/workspace-store.test.js` and `tests/server.test.js`: local storage and API boundary tests.
- `tests/auth.spec.js`: browser sign-in, QR decoding, admin enrollment, and sign-out.

See `docs/mermaid-renderer-changelog.md`, `docs/file-workspace-changelog.md`, `docs/page-themes-changelog.md`, `docs/admin-totp-login-changelog.md`, `docs/portable-bundle-changelog.md`, and `docs/audit-log-changelog.md` for behavior changes, and `THIRD-PARTY-NOTICES.txt` for software licenses.

# mermaid-editor
