# Page Themes Changelog

## Unreleased

- Added: A Page theme menu with Studio, Ocean, Forest, Sand, and Midnight styles for the overall application.
- Added: Coordinated colors for the header, editor, file folders, toolbars, controls, dialogs, and offline manual.
- Added: A remembered theme preference that restores on the next visit, with Studio as the fallback when browser storage is unavailable or invalid.
- Changed: The local service saves Page theme and Diagram theme independently for each signed-in account and restores both on sign-in. The standalone HTML continues to use browser storage.
- Changed: Page styling updates immediately while preserving diagram source, undo history, and the separately selected diagram theme. All six styles are bundled for offline use.
- Changed: Page theme moved to User Profile. The Admin Console and Audit logs follow the signed-in administrator's saved page theme.
- Changed: User Profile opens as a pane anchored to the editor header, so the workspace stays interactive while choosing a theme.
- Fixed: The Admin Console and Audit logs include the Page theme selector in User Profile and save changes to the same account preference used by the editor.
- Added: Darcula, a charcoal page theme with warm amber accents.
