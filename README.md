# Mermaid Studio — offline

A standalone Mermaid code editor with live diagram previews and PNG, JPG, PDF, and SVG downloads.

## Start with Drafts and Saved folders

From the project directory, run:

```sh
npm run start
```

Open **http://127.0.0.1:5173**. The service runs only on your computer and works without internet. It serves the built app and manages these actual disk folders:

```text
data/
  drafts/    working .mmd copies and their .json metadata
  saved/     saved, human-named .mmd files
```

Select a file in **Saved** to work on a copy in **Drafts**. Editing and autosave update that draft; the original saved file stays unchanged. **Save** overwrites the original, or asks for a name for a new diagram. **Save As** writes a differently named file and keeps the original. A successful save removes the working draft source and metadata. Failed saves and filename conflicts keep your draft and editor contents.

After saving, the workpad shows the clean saved file. Its next edit creates a new draft. Reopening a saved file with an existing draft resumes that draft. Reloading the app resumes this browser's last active document when it still exists. Use **New diagram** to start another file, or refresh the folder list after adding `.mmd` files to `data/saved` outside the app.

Each sidebar folder shows up to five files and its total count. **Show more** opens a larger file picker on the corresponding **Drafts** or **Saved** tab. Search filters the whole folder, with 25 matches per page and Previous/Next controls. Saved files are sorted by filename; drafts show the most recently edited first. Saved-file search matches filenames; draft search matches titles and original filenames. Searches ignore case and run locally. Selecting a file closes the picker and opens it in the editor. Listings load only filenames and metadata; diagram code is loaded when opened.

Use the sidebar's **left chevron** to collapse the file folders into a slim IDE-style rail on the left. Click the rail's **folder icon** to reopen them. **Files** in the workpad toolbar controls the same panel. Drag the divider between Code and Preview to adjust their widths; the focused divider also accepts Left/Right arrow keys and Home/End. The browser remembers the width ratio and sidebar preference when local storage is available. Narrow screens stack the editor and preview and initially hide the sidebar.

The local data folders include 60 saved **Demo** diagrams and 30 **Demo** drafts for testing the file browser. Fifteen drafts are edited copies of saved demos, so you can try Save and Save As. Search for `Demo`, `Flowchart`, `Timeline`, or `Payment` to explore the samples. Existing diagram files are preserved.

If an original file changes on disk after a draft was opened, Save refuses to overwrite those changes. Use Save As to preserve both versions. Do not edit or delete a draft's metadata file; keep the `.mmd` and `.json` pair together. The `data` directory is ignored by Git.

The server defaults to port 5173; `npm run start -- --port 5175` selects another port. Set `MERMAID_DATA_DIR` to a separate directory before starting if you want another storage location. Stop the service with **Ctrl+C**. If an earlier Vite process is still running on the port, stop it and run the updated command again.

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

Source files:

- `src/main.js`: editor, rendering, local draft, preview, and controls.
- `src/export.js`: image/PDF generation and downloads.
- `src/examples.js`: bundled Mermaid examples.
- `src/manual.js`: embedded syntax reference, local search, navigation, and copying.
- `src/documents.js`: disk-backed drafts, saved-file navigation, autosave, and Save/Save As.
- `src/layout.js`: draggable panes and collapsible file folders with remembered preferences.
- `server.mjs` and `server/`: local HTTP service and validated filesystem operations.
- `src/style.css` and `index.html`: responsive interface.
- `tests/offline.spec.js`: actual offline browser and file-download checks.
- `tests/service.spec.js`: local-service rendering and centered workpad dimensions.
- `tests/manual.spec.js`: offline manual, complete family coverage, and example rendering.
- `tests/workspace.spec.js`: file-workflow browser tests with physical disk checks.
- `tests/layout.spec.js`: pane resizing and sidebar preference checks.
- `tests/svg.spec.js`: SVG downloads, markup, background, and narrow-screen controls.
- `tests/workspace-store.test.js` and `tests/server.test.js`: local storage and API boundary tests.

See `docs/mermaid-renderer-changelog.md` and `docs/file-workspace-changelog.md` for behavior changes, and `THIRD-PARTY-NOTICES.txt` for bundled software licenses.
# mermaid-editor
