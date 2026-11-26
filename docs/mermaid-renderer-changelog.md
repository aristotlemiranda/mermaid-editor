# Mermaid Renderer Changelog

## Unreleased

- Changed: Editor toast notifications appear at the top center of the screen.
- Changed: The main workspace now spans the full browser width on desktop and mobile.
- Changed: The application is now Mermaid Code2Graph, with a larger mermaid icon inspired by graph nodes and a wordmark that emphasizes C, 2, and G.

- Added: Five selectable themes for the overall app, with a remembered Page theme menu; see `page-themes-changelog.md`.
- Changed: Enlarged preview grid dots and increased their contrast in light and dark themes so the grid is easier to see.
- Changed: Long lines in the SVG code viewer wrap to the available width while copied and downloaded SVG markup stays unchanged.
- Added: A draggable divider for adjusting editor and preview widths, with keyboard controls and remembered layout preferences.
- Added: A Files toggle to collapse the sidebar, plus a searchable, paginated file picker opened by Show more.
- Fixed: Editor content and SVG code controls stay within the available space in narrow windows.
- Added: Scalable SVG downloads alongside PNG, JPG, and PDF, with optional transparent backgrounds.
- Added: A preview control for viewing, copying, and downloading the generated SVG markup without rasterizing it.
- Added: Local Drafts/Saved file management with Save and Save As; see `file-workspace-changelog.md`.
- Fixed: Safari can download immediately after changing the output filename; unrelated form changes no longer rebuild the download button during its click.
- Added: A Clear shortcut in the editor toolbar that empties the code and preview while preserving undo.
- Fixed: The bundled engine information diagram now obtains visible dimensions when its SVG omits a viewBox.
- Added: An embedded offline syntax manual for all 36 bundled Mermaid diagram families, including all five C4 views, syntax tables, original complete examples, and version-specific limitations.
- Added: Local manual search, section navigation, example copying, and a Markdown manual download; no documentation is fetched at runtime.
- Changed: Centered the workpad and expanded it to occupy at least 80% of the screen area at supported desktop and mobile test sizes.
- Fixed: Normal previews could sit entirely below the visible area in shorter windows; the editor and preview now share the available viewport height.
- Added: A standalone HTML Mermaid editor that opens directly from disk and works without internet, a server, or an account.
- Added: Live and manual previews, syntax errors, example diagrams, theme selection, zoom/fit controls, and a responsive workspace.
- Added: PNG, JPG, and PDF downloads of the complete current diagram, with filename and quality controls and optional PNG transparency.
- Added: Local draft storage, Mermaid source import/export, and a bundled quick guide.
- Fixed: Dark-theme image exports preserve the diagram background so light text and connections remain readable.
- Security: Bundled all runtime libraries, blocked external network resources, enabled strict Mermaid rendering, and disabled downloads for invalid or pending source.
