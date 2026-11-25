# Offline Mermaid Renderer Implementation Plan

**Goal:** Deliver a single HTML Mermaid editor with offline preview and PNG/JPG/PDF downloads.

**Architecture:** Browser-only code bundles all assets and libraries into `dist/index.html`; no runtime fetches. `src/main.js` owns editing/rendering and `src/export.js` owns image/PDF conversion.

**Tech Stack:** JavaScript, Vite, Mermaid, CodeMirror, jsPDF, Playwright.

**Spec:** `docs/superpowers/specs/2026-11-25-mermaid-renderer-design.md`.

## Constraints
- Standalone, usable without internet, server, or package installation by the end user.
- Keep changes inside this new project; no Git staging, commits, or publication.
- Use strict Mermaid security and bundle all runtime dependencies.

## Review Focus
- Invalid/empty input must never export a stale diagram.
- Rapid edits must not let an old render replace a new one.
- File URLs must work without module or CDN fetches.
- Long labels and special characters must survive SVG image conversion.
- Canvas and PDF sizing must preserve aspect ratio and bound allocation.

## Tasks
- [x] Write browser tests first; confirm missing standalone artifact fails.
- [x] Build editor, preview, error handling, examples, and bounded offline downloads.
- [x] Build the single file; run browser tests offline, inspect screenshots, document usage and changelog.

## Verification
- `npm run build` passed; output contains one standalone HTML file.
- `npm test` passed all 11 offline browser tests, including actual PNG/JPG/PDF downloads, transparent/dark backgrounds, rapid edits, and label containment.
- JavaScript syntax checks passed. Desktop and mobile screenshots were inspected.
- Independent read-only code review reported no actionable findings.
- Safari and Firefox were not tested. No publication, staging, or commits were performed.
