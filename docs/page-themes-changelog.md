# Page Themes Changelog

## Unreleased

- Added: A Page theme menu with Studio, Ocean, Forest, Sand, and Midnight styles for the overall application.
- Added: Coordinated colors for the header, editor, file folders, toolbars, controls, dialogs, and offline manual.
- Added: A remembered theme preference that restores on the next visit, with Studio as the fallback when browser storage is unavailable or invalid.
- Changed: The local service saves Page theme and Diagram theme independently for each signed-in account and restores both on sign-in. The standalone HTML continues to use browser storage.
- Changed: Page styling updates immediately without changing diagram source, undo history, or the separately selected diagram theme. All five styles are bundled for offline use.
