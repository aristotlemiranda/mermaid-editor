# Admin and TOTP Login Changelog

## Unreleased

- Added: A local admin panel for creating users and displaying authenticator enrollment QR codes.
- Added: Username and authenticator code sign-in for users. The administrator can enroll their own authenticator and retire the bootstrap password.
- Security: The local editor and disk APIs require a session. Both local servers keep account files private, and used authenticator codes cannot be replayed.
- Security: Each account has one active session. A successful sign-in replaces that account's previous session.
- Added: Admin settings for session duration and grace, defaulting to 12 hours and 30 minutes. At the end of the duration, the user must confirm to renew. After grace, a new sign-in is required.
- Security: The service checks a hash of the browser cookie against the current session record in the account JSON.
- Changed: The editor header shows the signed-in username beside Sign out and drops the privacy tagline.
- Added: Administrators can remove user accounts and revoke their sessions from the user list.
