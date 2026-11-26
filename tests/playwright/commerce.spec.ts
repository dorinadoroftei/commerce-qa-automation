import { expect, test } from "@playwright/test";

test("PW-01 loads the later catalog page and flags nonpurchasable stock", async ({ page }) => {
  await page.goto("/");
  const cards = page.locator("#products li");
  await expect(cards).toHaveCount(2);
  await page.getByRole("button", { name: "Load more products" }).click();
  await expect(page.locator("#catalog-status")).toHaveText("All products loaded");
  await expect(cards).toHaveCount(5);
  const slugs = await cards.evaluateAll(elements =>
    elements.map(element => element.getAttribute("data-sku")?.trim().toUpperCase())
  );
  expect([...new Set(slugs)]).toEqual(["MUG-101", "PEN-102", "BAG-103", "NOTE-104"]);
  await expect(page.getByRole("button", { name: "Out of stock" })).toBeDisabled();
});

test("PW-02 rejects an overstock update and preserves the last valid subtotal", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Load more products" }).click();
  await page.getByRole("button", { name: "Add Cotton tote" }).click();
  const subtotal = page.locator("#cart-subtotal");
  await expect(subtotal).toHaveText("$18.75");
  await page.getByRole("button", { name: "Increase Cotton tote" }).click();
  await expect(subtotal).toHaveText("$37.50");
  await page.getByRole("button", { name: "Increase Cotton tote" }).click();
  await expect(page.getByRole("alert")).toHaveText("Requested quantity exceeds stock.");
  await expect(page.locator("#cart-count")).toHaveText("2");
  await expect(subtotal).toHaveText("$37.50");
});

test("PW-03 continues after synthetic session confirmation", async ({ page }) => {
  await page.goto("/?review=1");
  await expect(page.getByRole("heading", { name: "Catalog" })).toBeHidden();
  await page.getByRole("button", { name: "Confirm demo session" }).click();
  await expect(page.getByRole("button", { name: "Add Blue pen" })).toBeEnabled();
});
