# Offline Mermaid renderer

The user needs an editor that renders Mermaid code and downloads PDF, JPG, and PNG diagrams. Their explicit follow-up requires a standalone tool with no internet dependency.

Build a browser application whose distributable is one HTML file, opened directly from disk. Bundle Mermaid, the editor, styles, and PDF generation. No CDN, hosted API, external font, account, or runtime server. A local development build may install packages; the distributed application must not need those tools.

A split workspace shows the editor and preview. Debounced rendering, visible syntax errors, manual rendering, examples, zoom, theme selection, and local draft persistence support the main task. Exports represent the latest valid code only, preserve diagram proportions, and use bounded canvas sizes. Disable exports for invalid, empty, or pending code. Solid backgrounds follow the diagram theme; PNG optionally supports transparency.

Use JavaScript, Vite single-file bundling, Mermaid, CodeMirror, and jsPDF. A server-backed app or CDN-based page adds a runtime dependency the user ruled out. Framework state management is unnecessary for this focused tool. These technology and visual choices are implementation decisions.

Verify the built file from a file URL with the browser offline, exercise edits and errors, render every included example, inspect diagram bounds, and check signatures of actual downloaded files. Do not publish this standalone application. Existing sibling projects remain untouched.
