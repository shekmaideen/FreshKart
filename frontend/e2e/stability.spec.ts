import { test, expect } from "@playwright/test";

for (const [path, role] of [
  ["admin", "admin"],
  ["delivery", "rider"],
]) {
  test(path + " sign-in stays mounted while typing", async ({ page }) => {
    let checks = 0;
    page.on("request", (r) => {
      if (r.url().endsWith("/" + role + "/data")) checks++;
    });
    await page.goto("/" + path);
    const login = page.locator("input[name=login]");
    await expect(login).toBeVisible();
    const original = await login.elementHandle();
    await page.waitForTimeout(3500);
    await login.fill("unfinished");
    await page.waitForTimeout(3100);
    const password = page.locator("input[name=password]");
    await password.fill("typing");
    await page.evaluate(() => {
      window.dispatchEvent(new Event("focus"));
      window.dispatchEvent(new Event("online"));
    });
    // Cross the old 5-second polling boundary.
    await page.waitForTimeout(6200);
    await expect(login).toHaveValue("unfinished", { timeout: 500 });
    await expect(password).toBeFocused();
    await expect(password).toHaveValue("typing");
    expect(await original!.evaluate((node) => node.isConnected)).toBe(true);
    expect(checks).toBe(1);
  });
}

test("admin keeps an unfinished product edit", async ({ page }) => {
  await page.goto("/admin");
  await page.locator("[name=login]").fill("admin");
  await page.locator("[name=password]").fill("FreshDemo!2026");
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.getByRole("button", { name: "Products", exact: true }).click();
  await page.getByRole("button", { name: "Add Product" }).click();
  const draft = page.locator("input[name=name]");
  await draft.fill("Unfinished product");
  let checks = 0;
  page.on("request", (r) => {
    if (r.url().endsWith("/admin/data")) checks++;
  });
  await page.waitForTimeout(6200);
  await expect(draft).toHaveValue("Unfinished product");
  await expect(draft).toBeFocused();
  expect(checks).toBe(0);
});
