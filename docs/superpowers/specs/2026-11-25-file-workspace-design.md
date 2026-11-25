# Local file workspace

User-authorized requirements: actual disk folders (the user selected option 1), Drafts and Saved navigation, opening a saved file creates an editable draft copy, Save overwrites the original or Save As creates a differently named file, and only a successful save removes the draft. Keep all operation offline on the user's computer. Preserve the existing renderer, manual, clear/undo, and diagram exports.

## Storage and service

`npm run start` runs a Node standard-library HTTP server bound to `127.0.0.1:5173`. It serves the built single-file app from `dist/index.html` and the API below. `--port` overrides the port. `MERMAID_DATA_DIR` overrides the default project `data` directory for isolated testing. Never serve the data directory as static assets. Validate Host and Origin, reject cross-origin mutations, accept JSON bodies with a bounded size, and return safe JSON errors without logging source payloads.

Saved files are human-named `data/saved/<name>.mmd`. Drafts are UUID-named `data/drafts/<id>.mmd` plus `<id>.json` metadata containing title, sourceName/sourceHash where applicable, and updatedAt. Validate IDs and names, disallow paths, bound code to 50,000 characters, and write using temporary sibling files plus rename. Save As must reject an existing name, including a case-insensitive collision. Ordinary Save may overwrite the original selected file; detect conflicting external edits using the original content hash. Write the saved file successfully before removing draft source and metadata. A failed save retains the draft.

Opening a saved file with an existing draft for that origin reuses the draft rather than losing edits. Saved diagrams are not changed by editing or Clear until the user chooses Save. After Save, the active document is a clean saved file with no draft copy; its next edit creates a new draft.

## API contract

- GET `/api/workspace` -> `{ storagePath, drafts: DraftSummary[], saved: SavedSummary[] }`.
- POST `/api/drafts` with `{code,title}` -> Draft.
- GET `/api/drafts/:id` -> Draft.
- PUT `/api/drafts/:id` with `{code,title}` -> Draft.
- GET `/api/saved/:encodedName` -> Saved.
- POST `/api/saved/:encodedName/open` with `{}` -> Draft (reuse existing origin draft if present).
- POST `/api/drafts/:id/save` with `{saveAs?:boolean,name?:string}` -> Saved. New unassociated drafts require `name`; `saveAs:true` always creates a new name.

Draft: `{ id, title, code, sourceName:null|string, sourceHash:null|string, updatedAt }`.
DraftSummary omits code/sourceHash. Saved: `{ name, title, code, hash, updatedAt }`; SavedSummary omits code/hash. Titles default to `Untitled diagram` and are limited to 80 characters. Saved name includes `.mmd`; normalize a supplied base name by adding that extension. Errors: `{error:string,code:string}` with 400 validation, 404 missing, 409 collision/conflict, 500 I/O failures.

## Browser contract

`setupDocuments({getCode,setCode,getTitle,setTitle,setReadOnly,notify})` in `src/documents.js` returns `{changed()}`. Root calls `changed()` for user code/title edits; the controller suppresses it during its own file loading. setCode renders immediately. It debounces draft writes, flushes before switching files or saving, serializes operations, and does not discard newer edits if a write is in flight. Navigation and explicit saving temporarily make the editor and title read-only. New starts an empty new diagram after preserving pending edits. Save with an origin overwrites it; Save without one opens Save As. Save As opens a native dialog. Folder lists refresh after writes.

Use a storage-specific last-active localStorage key to resume an existing draft or a clean saved file. Do not automatically open another browser user's most recent draft merely because it exists in the directory. The file:// build remains usable for rendering, manual, and exports, but file management clearly indicates that `npm run start` is needed and disables disk Save actions. No remote service or external URL is used.

DOM owned by root: `file-new`, `file-save`, `file-save-as`, `file-refresh`, `draft-list`, `saved-list`, `draft-count`, `saved-count`, `file-status`, `storage-location`, `active-file-label`, `file-save-dialog`, `save-file-form`, `save-file-name`, `save-file-error`, `save-file-confirm`. Existing `diagram-title` is still the title input. Use textContent for filenames and button DOM APIs; never interpret disk filenames as HTML. File buttons in lists use classes `file-entry` and `active`, with title and origin as separate text nodes/spans.

## Verification

Focused Node tests for copying/reusing drafts, update/save, overwrite versus Save As, collisions, external conflicts, path validation, failed-save retention, and API boundaries. Browser lifecycle tests use an isolated data directory and port 5174; never modify real user diagrams. Confirm physical files, draft cleanup after Save, Save As preserving the original, resumed drafts, and the standalone fallback. Run the existing Chrome/WebKit suite and rebuild the single HTML.
