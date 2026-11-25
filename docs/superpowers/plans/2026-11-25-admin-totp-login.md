# Admin and TOTP Login Implementation Plan

> **For agentic workers:** Use superpowers:executing-plans for inline execution.

**Goal:** Add local admin and authenticator sign-in to the Mermaid Studio service.

**Architecture:** The Node service owns the account files and sessions. It serves small sign-in and admin pages, gates the existing workspace API, and keeps the built offline editor portable.

**Tech stack:** Node.js 22.12+, OTPAuth, node-qrcode, Playwright.

**Spec:** [Admin management and TOTP login](../specs/2026-11-25-admin-totp-login-design.md)

- [x] Exercise the HTTP contract in `tests/server.test.js` with isolated data and a controlled clock. Check protected routes, user creation, admin enrollment and replay rejection after restart, throttling, and logout.
- [x] Add `server/accounts.js` for bootstrap and atomic JSON updates. Add `server/auth.js` for login, sessions, authorization and enrollment routes. Wire them through `server/app.js` without changing existing diagram responses.
- [x] Add service-served forms and QR enrollment in `server/account-pages.js`. Add editor sign-out and admin navigation in `index.html` and `src/main.js`. Exercise both roles through the UI in `tests/auth.spec.js`.
- [x] Update existing server/browser test fixtures to sign in through the real bootstrap endpoint. Build, run the Node and Playwright suites, and check the final diff.
- [x] Document both JSON structures, enrollment, and recovery in README. Add an Unreleased changelog. Keep theme preferences as a follow-up.

The review added regression coverage for sign-out after a failed draft write and for keeping runtime data out of Vite's development server.
