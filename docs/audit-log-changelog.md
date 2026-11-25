# Audit Log Changelog

## Unreleased

- Added: The local service records successful sign-ins and sign-outs, draft and file changes, and administrator changes to user accounts, authenticators, and session settings under the workspace data directory.
- Added: **Audit logs** in the admin panel lets administrators browse available Singapore dates and shows each day's activity newest first, with SGT times and descriptions that name affected files, drafts, and accounts.
- Changed: The **Audit logs** link in Admin Console now has a document icon beside its label.
- Changed: An `audit-YYYY-MM-DD.json` file is created on the first event of each Singapore day. Previously recorded `audit.json` history remains visible by date.
- Changed: Selecting an audit date immediately loads its entries.
- Added: Session settings changes record both the previous and new session duration and grace period.
- Security: The audit log stores activity metadata and keeps credentials and diagram contents out of the records. If the log is unavailable, completed workspace and account operations still succeed.
