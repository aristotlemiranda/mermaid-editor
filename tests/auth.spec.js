import { expect, test } from "@playwright/test";
import { once } from "node:events";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import jsQR from "jsqr";
import { TOTP, URI } from "otpauth";
import { createWorkspaceServer } from "../server/app.js";

async function readEnrollment(page, username) {
  const image = page.getByRole("img", { name: "Authenticator setup QR code" });
  await expect(image).toBeVisible();
  const { pixels, width, height } = await image.evaluate(async (qr) => {
    await qr.decode();
    const canvas = document.createElement("canvas");
    canvas.width = qr.naturalWidth;
    canvas.height = qr.naturalHeight;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(qr, 0, 0);
    return {
      pixels: Array.from(ctx.getImageData(0, 0, canvas.width, canvas.height).data),
      width: canvas.width,
      height: canvas.height,
    };
  });
  const decoded = jsQR(Uint8ClampedArray.from(pixels), width, height);
  expect(decoded, "The displayed QR must be scannable").not.toBeNull();
  const totp = URI.parse(decoded.data);
  expect(totp.issuer).toBe("Mermaid Code2Graph");
  expect(totp.label).toBe(username);
  expect(totp.algorithm).toBe("SHA1");
  expect(totp.digits).toBe(6);
  expect(totp.period).toBe(30);
  await expect(page.getByTestId("setup-key")).toHaveText(totp.secret.base32);
  return totp;
}

async function signOutFromProfile(page) {
  await expect(page.getByRole("button", { name: "Sign out", exact: true })).toHaveCount(0);
  await page.getByRole("button", { name: "User Profile", exact: true }).click();
  const profile = page.getByRole("region", { name: "User Profile", exact: true });
  const signOut = profile.getByRole("button", { name: "Sign out", exact: true });
  await expect(signOut.locator("svg")).toBeVisible();
  await signOut.click();
}

test("admin console can change the password, rotate the setup key, and disable the authenticator", async ({ page }) => {
  const dataDir = mkdtempSync(join(tmpdir(), "mermaid-admin-credentials-"));
  const timestamp = 1700000000000;
  const server = createWorkspaceServer({ dataDir, now: () => timestamp });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const url = `http://127.0.0.1:${server.address().port}`;
  const newPassword = "a replacement admin password";
  try {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`${url}/admin/login`);
    await page.getByLabel("Username").fill("admin");
    await page.getByLabel("Password").fill("admin");
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    const enable = page.getByRole("button", { name: "Enable authenticator" });
    const reset = page.getByRole("button", { name: "Reset authenticator" });
    const disable = page.getByRole("button", { name: "Disable authenticator" });
    await expect(enable).toBeVisible();
    await expect(reset).toBeHidden();
    await expect(disable).toBeHidden();
    await enable.click();
    const original = await readEnrollment(page, "admin");
    const confirmSetup = page.getByRole("button", { name: "Confirm setup" });
    await page.getByLabel("Authenticator code").fill(original.generate({ timestamp }));
    await confirmSetup.click();
    await expect(reset).toBeVisible();

    await page.getByRole("button", { name: "Change administrator password" }).click();
    const password = page.getByRole("dialog", { name: "Change administrator password" });
    await password.getByLabel("Current administrator password").fill("admin");
    await password.getByLabel("New password", { exact: true }).fill(newPassword);
    await password.getByLabel("Confirm new password").fill(newPassword + "x");
    await password.getByRole("button", { name: "Change password" }).click();
    await expect(password.getByRole("alert")).toHaveText("The new passwords do not match.");
    await password.getByLabel("New password", { exact: true }).fill(newPassword);
    await password.getByLabel("Confirm new password").fill(newPassword);
    await password.getByRole("button", { name: "Change password" }).click();
    await expect(password).toBeHidden();
    await expect(page.getByText("Administrator password changed.", { exact: true })).toBeVisible();

    await reset.click();
    const resetDialog = page.getByRole("dialog", { name: "Reset authenticator" });
    await resetDialog.getByLabel("Current administrator password").fill("admin");
    await resetDialog.getByRole("button", { name: "Generate new setup key" }).click();
    await expect(resetDialog.getByRole("alert")).toBeVisible();
    await resetDialog.getByLabel("Current administrator password").fill(newPassword);
    await resetDialog.getByRole("button", { name: "Generate new setup key" }).click();
    const replacement = await readEnrollment(page, "admin");
    expect(replacement.secret.base32).not.toBe(original.secret.base32);
    await page.getByLabel("Authenticator code").fill(replacement.generate({ timestamp }));
    let releaseConfirmation;
    const confirmationPending = new Promise((resolve) => { releaseConfirmation = resolve; });
    await page.route(`${url}/api/admin/totp/confirm`, async (route) => {
      await confirmationPending;
      await route.continue();
    }, { times: 1 });
    try {
      await confirmSetup.click();
      await expect(page.getByRole("button", { name: "Close setup" })).toBeDisabled();
      await page.keyboard.press("Escape");
      await expect(confirmSetup).toBeVisible();
    } finally {
      releaseConfirmation();
    }
    await expect(page.getByText("Authenticator reset.", { exact: true })).toBeVisible();

    await disable.click();
    const disableDialog = page.getByRole("dialog", { name: "Disable authenticator" });
    await disableDialog.getByLabel("Current administrator password").fill(newPassword);
    await disableDialog.getByRole("button", { name: "Disable authenticator" }).click();
    await expect(page.getByText("Authenticator disabled. Use your administrator password to sign in.")).toBeVisible();
    await expect(enable).toBeVisible();
    await expect(reset).toBeHidden();
    await signOutFromProfile(page);
    await page.getByRole("link", { name: "Administrator sign-in" }).click();
    await page.getByLabel("Username").fill("admin");
    await page.getByLabel("Password").fill(newPassword);
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await expect(enable).toBeVisible();
  } finally {
    await new Promise((resolve) => server.close(resolve));
    rmSync(dataDir, { recursive: true, force: true });
  }
});

test("admin manages a user and switches their own account to authenticator sign-in", async ({ page }) => {
  const dataDir = mkdtempSync(join(tmpdir(), "mermaid-auth-tests-"));
  let timestamp = 1700000000000;
  writeFileSync(join(dataDir, "audit-2023-11-14.json"), JSON.stringify([{
    timestamp: "2023-11-14T15:30:00.000Z",
    username: "previous-user",
    role: "user",
    action: "file_created",
    fileName: "Previous.mmd",
  }]));
  const server = createWorkspaceServer({ dataDir, now: () => timestamp });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const url = `http://127.0.0.1:${server.address().port}`;
  try {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`${url}/admin`);
    await expect(page).toHaveURL(`${url}/admin/login`);
    await expect(page).toHaveTitle("Administrator sign-in · Mermaid Code2Graph");
    const brand = page.getByRole("link", { name: "Mermaid Code2Graph" });
    await expect(brand.locator("img")).toHaveJSProperty("naturalWidth", 128);
    await page.getByLabel("Username").fill("admin");
    await page.getByLabel("Password").fill("admin");
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    const adminConsoleHeading = page.getByRole("heading", { name: "Admin Console" });
    await expect(adminConsoleHeading).toBeVisible();
    await expect(page).toHaveTitle("Admin Console · Mermaid Code2Graph");
    await expect(page.locator("header").getByText("Hello, admin!", { exact: true })).toBeVisible();
    const openEditor = page.getByRole("link", { name: "Open Editor", exact: true });
    await expect(openEditor.locator("svg")).toBeVisible();

    await page.setViewportSize({ width: 320, height: 844 });
    await openEditor.click();
    await expect(page.locator(".app-header").getByText("Hello, admin!", { exact: true })).toBeInViewport();
    const adminConsoleLink = page.getByRole("link", { name: "Admin Console", exact: true });
    await expect(adminConsoleLink.locator("svg")).toBeVisible();
    expect(await page.locator(".app-header").evaluate((element) => element.scrollWidth)).toBeLessThanOrEqual(320);
    await adminConsoleLink.click();
    await expect(adminConsoleHeading).toBeVisible();
    await page.setViewportSize({ width: 390, height: 844 });

    await page.getByLabel("New username").fill("alice");
    await page.getByRole("button", { name: "Create user" }).click();
    const user = await readEnrollment(page, "alice");
    await expect(page.locator("#user-list").getByRole("listitem").filter({ hasText: "alice" })).toBeVisible();
    await page.getByRole("button", { name: "Close setup" }).click();
    await expect(page.getByTestId("setup-key")).toBeEmpty();

    await page.getByRole("button", { name: "Enable authenticator" }).click();
    const admin = await readEnrollment(page, "admin");
    await page.getByLabel("Authenticator code").fill(admin.generate({ timestamp }));
    await page.getByRole("button", { name: "Confirm setup" }).click();
    await expect(page.getByText("Authenticator enabled.")).toBeVisible();
    await signOutFromProfile(page);
    await expect(page).toHaveURL(`${url}/login`);

    await page.getByLabel("Username").fill("alice");
    await page.getByLabel("Authenticator code").fill(user.generate({ timestamp }));
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await expect(page.locator("#render-status")).toHaveText("Up to date");
    const header = page.locator(".app-header");
    await page.setViewportSize({ width: 320, height: 844 });
    await expect(header.getByText("Hello, alice!", { exact: true })).toBeInViewport();
    await expect(header).not.toContainText("Yours, on your device");
    expect(await header.evaluate((element) => element.scrollWidth)).toBeLessThanOrEqual(320);
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(adminConsoleLink).toBeHidden();
    const denied = await page.request.get(`${url}/admin`);
    expect(denied.status()).toBe(403);
    const unsavedCode = "flowchart LR\n A[Unsaved draft] --> B";
    rmSync(join(dataDir, "drafts"), { recursive: true });
    writeFileSync(join(dataDir, "drafts"), "unavailable");
    await page.locator(".cm-content").fill(unsavedCode);
    await signOutFromProfile(page);
    await expect(page).toHaveURL(`${url}/login`);
    expect((await page.request.get(`${url}/api/workspace`)).status()).toBe(401);
    expect(await page.evaluate(() => JSON.parse(
      localStorage.getItem("mermaid-studio-offline-v1"),
    ).code)).toBe(unsavedCode);

    timestamp += 30000;
    await page.getByRole("link", { name: "Administrator sign-in" }).click();
    await expect(page.getByLabel("Password")).toHaveCount(0);
    await page.getByLabel("Username").fill("admin");
    await page.getByLabel("Authenticator code").fill(admin.generate({ timestamp }));
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await expect(adminConsoleHeading).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);

    const remove = page.getByRole("button", { name: "Remove alice", exact: true });
    await remove.click();
    const confirmation = page.getByRole("dialog", { name: "Remove user?" });
    await expect(confirmation).toContainText("alice");
    await confirmation.getByRole("button", { name: "Cancel" }).click();
    await expect(remove).toBeVisible();
    await remove.click();
    await confirmation.getByRole("button", { name: "Remove user", exact: true }).click();
    await expect(confirmation).toBeHidden();
    await expect(page.getByText("alice removed.", { exact: false })).toBeVisible();
    await page.reload();
    await expect(page.getByText("No users yet.")).toBeVisible();

    const auditLogs = page.getByRole("link", { name: "Audit logs", exact: true });
    await expect(auditLogs.locator("svg")).toBeVisible();
    await auditLogs.click();
    await expect(adminConsoleLink.locator("svg")).toBeVisible();
    await expect(page).toHaveURL(`${url}/admin/audit`);
    await expect(page.locator("header").getByText("Hello, admin!", { exact: true })).toBeVisible();
    const audit = page.getByRole("table", { name: "Audit activity" });
    await expect(audit.getByRole("row").nth(1)).toContainText('Admin deleted user "alice"');
    await expect(audit.getByRole("cell", { name: 'Admin created user "alice"' })).toBeVisible();
    await expect(audit.getByRole("row").filter({ hasText: "signed out" })).toHaveCount(2);
    const auditDate = page.getByLabel("Audit date (SGT)");
    await expect(auditDate).toHaveValue("2023-11-15");
    await auditDate.selectOption("2023-11-14");
    await expect(page).toHaveURL(`${url}/admin/audit?date=2023-11-14`);
    await expect(page.getByRole("button", { name: "View date" })).toHaveCount(0);
    await expect(auditDate).toHaveValue("2023-11-14");
    await expect(audit.getByRole("cell", { name: 'previous-user created file "Previous.mmd"' })).toBeVisible();
    await expect(audit.getByRole("cell", { name: "2023-11-14 23:30:00" })).toBeVisible();
    await expect(audit.getByRole("cell", { name: 'Admin deleted user "alice"' })).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
    await signOutFromProfile(page);
    await expect(page).toHaveURL(`${url}/login`);
  } finally {
    await new Promise((resolve) => server.close(resolve));
    rmSync(dataDir, { recursive: true, force: true });
  }
});

test("theme choices follow the signed-in user in the same browser", async ({ page }) => {
  const dataDir = mkdtempSync(join(tmpdir(), "mermaid-theme-tests-"));
  let timestamp = 1700000000000;
  const server = createWorkspaceServer({ dataDir, now: () => timestamp });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const url = `http://127.0.0.1:${server.address().port}`;
  const request = (path, data) => page.request.post(url + path, { data });
  const login = async (username, secret) => {
    const otp = new TOTP({ secret }).generate({ timestamp });
    expect((await request("/api/auth/login", { username, otp })).ok()).toBe(true);
    await page.goto(url);
    await expect(page.locator("#render-status")).toHaveText("Up to date");
  };
  try {
    expect((await request("/api/auth/admin-login", { username: "admin", password: "admin" })).ok()).toBe(true);
    const alice = await (await request("/api/admin/users", { username: "alice" })).json();
    const bob = await (await request("/api/admin/users", { username: "bob" })).json();
    const profile = page.getByRole("region", { name: "User Profile", exact: true });
    const pageTheme = profile.getByRole("combobox", { name: "Page theme", exact: true });
    const previewTheme = page.getByRole("combobox", { name: "Diagram theme", exact: true });
    const toggleProfile = () => page.getByRole("button", { name: "User Profile", exact: true }).click();
    const selectPageTheme = async (value) => {
      await toggleProfile();
      await pageTheme.selectOption(value);
      await toggleProfile();
    };
    const checkThemes = async (pageValue, previewValue) => {
      await toggleProfile();
      await expect(pageTheme).toHaveValue(pageValue);
      await toggleProfile();
      await expect(previewTheme).toHaveValue(previewValue);
      await expect(page.locator("html")).toHaveAttribute("data-page-theme", pageValue);
    };

    await page.goto(url);
    await selectPageTheme("darcula");
    const editorSurface = await page.locator(".app-header").evaluate(
      (header) => getComputedStyle(header).backgroundColor,
    );
    await page.getByRole("link", { name: "Admin Console", exact: true }).click();
    await expect(page.locator("html")).toHaveAttribute("data-page-theme", "darcula");
    await expect(page.locator("main .panel").first()).toHaveCSS("background-color", editorSurface);
    await toggleProfile();
    await expect(pageTheme).toHaveValue("darcula");
    await expect(pageTheme.locator("option")).toHaveText([
      "Studio", "Ocean", "Forest", "Sand", "Midnight", "Darcula",
    ]);
    await pageTheme.selectOption("forest");
    await expect(page.locator("html")).toHaveAttribute("data-page-theme", "forest");
    await toggleProfile();
    await page.getByRole("link", { name: "Audit logs", exact: true }).click();
    await expect(page.locator("html")).toHaveAttribute("data-page-theme", "forest");
    await toggleProfile();
    await expect(pageTheme).toHaveValue("forest");
    await pageTheme.selectOption("midnight");
    await expect(page.locator("html")).toHaveAttribute("data-page-theme", "midnight");
    await toggleProfile();
    await page.getByRole("link", { name: "Open Editor", exact: true }).click();
    await checkThemes("midnight", "studio");

    await login("alice", alice.secret);
    await checkThemes("studio", "studio");
    await selectPageTheme("ocean");
    await previewTheme.selectOption("dark");
    await signOutFromProfile(page);
    await expect(page).toHaveURL(`${url}/login`);
    await login("bob", bob.secret);
    await checkThemes("studio", "studio");
    await selectPageTheme("sand");
    await signOutFromProfile(page);
    await expect(page).toHaveURL(`${url}/login`);
    timestamp += 30000;
    await login("alice", alice.secret);
    await checkThemes("ocean", "dark");
    await page.reload();
    await checkThemes("ocean", "dark");
  } finally {
    await new Promise((resolve) => server.close(resolve));
    rmSync(dataDir, { recursive: true, force: true });
  }
});

test("admin sets the session limits, confirms after the deadline, and is signed out after grace", async ({ page }) => {
  const dataDir = mkdtempSync(join(tmpdir(), "mermaid-session-tests-"));
  let timestamp = 1700000000000;
  const minute = 60_000;
  const server = createWorkspaceServer({ dataDir, now: () => timestamp });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const url = `http://127.0.0.1:${server.address().port}`;
  const adminLogin = () => page.request.post(`${url}/api/auth/admin-login`, {
    data: { username: "admin", password: "admin" },
  });
  try {
    await page.clock.install();
    expect((await adminLogin()).ok()).toBe(true);
    await page.goto(`${url}/admin`);
    const duration = page.getByLabel("Session duration (hours)");
    const grace = page.getByLabel("Grace period (minutes)");
    await expect(duration).toHaveValue("12");
    await expect(grace).toHaveValue("30");
    await duration.fill("1");
    await grace.fill("5");
    await page.getByRole("button", { name: "Save session settings" }).click();
    await expect(page.getByText("Session settings saved.")).toBeVisible();

    expect((await adminLogin()).ok()).toBe(true);
    await page.reload();
    const prompt = page.getByRole("dialog", { name: "Are you still there?" });
    await expect(prompt).toBeHidden();
    timestamp += 60 * minute;
    await page.clock.fastForward(60 * minute);
    await expect(prompt).toBeVisible();
    await page.getByRole("button", { name: "Yes, keep me signed in" }).click();
    await expect(prompt).toBeHidden();
    await expect(page).toHaveURL(`${url}/admin`);
    expect((await page.request.get(`${url}/api/auth/session`)).ok()).toBe(true);

    timestamp += 65 * minute;
    await page.clock.fastForward(65 * minute);
    await expect(page.getByText("Session expired. Sign in again.")).toBeVisible();
    expect((await page.request.get(`${url}/api/auth/session`)).status()).toBe(401);
  } finally {
    await new Promise((resolve) => server.close(resolve));
    rmSync(dataDir, { recursive: true, force: true });
  }
});
