# Admin and TOTP Login Changelog

## Unreleased

- Added: A local admin panel for creating users and displaying authenticator enrollment QR codes.
- Added: Username and authenticator code sign-in for users. The administrator can enroll their own authenticator and use it to sign in.
- Added: Signed-in administrators can change the default `admin` password from the Admin Console.
- Added: Administrators can disable their authenticator or rotate its setup key after confirming their current password. The existing key stays active until a code from the new key is confirmed.
- Security: Audit logs record administrator password changes and authenticator disable and reset actions without recording passwords or setup keys.
- Security: The local editor and disk APIs require a session. Both local servers keep account files private, and used authenticator codes cannot be replayed.
- Security: Each account has one active session. A successful sign-in replaces that account's previous session.
- Added: Admin settings for session duration and grace, defaulting to 12 hours and 30 minutes. At the end of the duration, the user must confirm to renew. After grace, a new sign-in is required.
- Security: The service checks a hash of the browser cookie against the current session record in the account JSON.
- Changed: The editor header shows the signed-in username beside Sign out and drops the privacy tagline.
- Added: Administrators can remove user accounts and revoke their sessions from the user list.
