# Local File Workspace Changelog

## Unreleased

- Added: Users with draft deletion permission can delete shared drafts from the sidebar or file browser after confirming. The action removes the draft source and metadata, keeps any original saved file, and records the deletion in Audit logs.
- Added: Users with saved-file deletion permission can delete a saved copy after confirming. Existing drafts remain available and can be saved under a new name.
- Fixed: If someone deletes an open shared draft, the editor can autosave subsequent edits to a new draft.
- Removed: The duplicate Files button beside Save and Save As. The folder icon on the left still opens and closes the file sidebar.
- Added: File folders that collapse left into an IDE-style rail and reopen from its folder icon, with remembered visibility preferences.
- Added: Compact sidebar lists with five entries per folder and Show more buttons that open a larger file picker.
- Added: Offline filename and draft-title search, separate Drafts/Saved tabs, and 25-entry pages for browsing large folders.
- Changed: Folder listings read names and draft metadata without reading every diagram's source; source loads when a file is opened.
- Added: Demo diagrams in the local data folders for exercising search, paging, draft editing, Save, and Save As. Existing user files are preserved.
- Added: Actual `data/drafts` and `data/saved` folders managed by the offline local service.
- Added: A file browser for opening drafts and saved Mermaid files, plus New, Save, Save As, and folder refresh actions.
- Added: Opening a saved file creates an editable draft copy; edits are written to the draft and leave the original unchanged until Save.
- Added: Save updates the original file, while Save As creates a differently named file. Successful saves remove the working draft source and metadata.
- Added: Draft recovery, serialized autosave, atomic file writes, collision checks, and protection against overwriting external changes.
- Fixed: Undo histories stay separate when switching files, while Save and Save As retain undo for the current working diagram.
- Security: The service binds to loopback, validates requests and filenames, and does not expose data files as static web content. Local API access stays on the same origin.
