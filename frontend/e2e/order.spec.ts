import { test, expect } from "@playwright/test";
test("shop to settlement", async ({ page: p }) => {
  const click = async (name: string) =>
    p
      .getByRole("button", { name, exact: true })
      .first()
      .click({ timeout: 7000 });
  const fill = async (k, v) =>
    p.locator('[name="' + k + '"]').fill(v, { timeout: 6000 });
  const login = async (role, pw) => {
    await p.goto(role === "admin" ? "/admin" : "/delivery");
    await fill("login", role);
    await fill("password", pw);
    await click("Sign in");
  };
  await login("admin", "FreshDemo!2026");
  await click("Areas");
  await click("Edit");
  await click("Draw another zone");
  const canvas=p.locator('.zone-map')
  for(const [x,y] of [[80,100],[125,100],[125,142]])await canvas.click({position:{x,y}})
  await canvas.screenshot({path:"test-results/zones.png"})
  await click("Finish zone")
  await click("Save")
  await expect(p.getByText(/2 mapped zones/)).toBeVisible()
  await click("Products");
  await click("Add Product");
  await fill("sku", "TEST");
  await fill("name", "Test Fillet");
  await fill("price", "300");
  await fill("stock", "5000");
  await click("Save");
  await expect(p.getByText("Test Fillet")).toBeVisible();
  await p.setViewportSize({ width: 390, height: 844 });
  await p
    .context()
    .setGeolocation({ latitude: 8.805, longitude: 78.145, accuracy: 12 });
  await p.context().grantPermissions(["geolocation"]);
  await p.goto("/");
  await expect(p.getByText(/Delivery available .* Thoothukudi/)).toBeVisible();
  await click("Choose on map");
  await expect(p.locator(".zone-map")).toBeVisible();
  await expect(p.getByText("Open in Google Maps")).toHaveAttribute(
    "href",
    /maps.*Thoothukudi/,
  );
  await click("Close");
  await p.getByPlaceholder("Search chicken").fill("Test Fillet");
  await p.getByLabel("Weight for Test Fillet").selectOption("500");
  await click("Add to cart");

  await click("Checkout");
  for (const [k, v] of Object.entries({
    name: "Test buyer",
    mobile: "9000000000",
    house: "1",
    street: "Test St",
    area: "Test area",
  }))
    await fill(k, v);
  await click("Place demo order");
  await expect(p.getByText("Order placed")).toBeVisible();
  await p.goto("/admin");
  await click("Orders");
  await click("Confirmed");
  await expect(p.getByText(/Demo rider/).first()).toBeVisible();
  await login("rider", "RiderDemo!2026");
  await expect(p.getByText("Directions")).toHaveAttribute(
    "href",
    /maps.*dir.*destination=.*8.805.*78.145/,
  );
  await click("Accepted");
  await expect(p.getByText(/· Accepted/)).toBeVisible();
  await p.goto("/admin");
  await click("Preparing");
  await click("Ready");
  await expect(
    p.locator(".receipt").getByText("Ready", { exact: true }),
  ).toBeVisible();
  await p.goto("/delivery");
  await click("Picked up");
  await click("Out for delivery");
  await click("Collect payment");
  await p.locator("[name=confirmed]").check();
  await click("Save");
  await expect(p.getByText(/Paid · Due/)).toBeVisible();
  await click("Delivered");
  await expect(
    p.locator(".receipt").getByText("Delivered", { exact: true }),
  ).toBeVisible();
  await p.goto("/admin");
  await click("Collections");
  await click("Verify collection");
  await click("Settle");
  await fill("amount", "185");
  await click("Save");
  await expect(p.getByText(/· Settled/)).toBeVisible();
});
