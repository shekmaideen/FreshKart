import { test, expect } from "@playwright/test";
for (const width of [360, 390, 430, 768, 1366, 1920]) {
  test("storefront fits " + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    await expect(page.locator(".product").first()).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
    if ([360, 1366].includes(width))
      await page.screenshot({ path: "../../../work/shop-" + width + ".png" });
  });
}
