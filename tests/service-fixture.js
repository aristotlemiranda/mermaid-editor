import { expect, test as base } from "@playwright/test";

export const test = base.extend({
  storageState: async ({ playwright, baseURL }, use) => {
    const client = await playwright.request.newContext({ baseURL });
    try {
      const login = await client.post("/api/auth/admin-login", {
        data: { username: "admin", password: "admin" },
      });
      expect(login.ok()).toBe(true);
      await use(await client.storageState());
    } finally {
      await client.dispose();
    }
  },
});

export { expect };
