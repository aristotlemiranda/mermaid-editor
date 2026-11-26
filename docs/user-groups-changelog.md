# User Groups Changelog

## Unreleased

- Changed: Group save, delete, and error messages appear at the top of the screen.
- Added: Administrators can create, edit, and delete user groups in the Admin Console. Checkboxes grant draft deletion, saved-file deletion, audit viewing, user creation, and user deletion.
- Changed: Group membership uses separate Available users and Group members lists. Move selected users with arrows or drag individual users between the lists, then save the group.
- Security: The service combines the permissions from all groups a user belongs to and enforces grants on each request. Group changes take effect for active sessions, and the Audit logs record changes to groups.
- Security: An account created by a delegated user starts without a group when Default access contains permissions that the creator lacks.
- Changed: The Default access group initially grants draft deletion to existing and new users. Administrators can edit this group and manage its members.
