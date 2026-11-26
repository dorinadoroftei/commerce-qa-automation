import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { startServer } from "../../app/server.mjs";

let instance;
before(async () => { instance = await startServer(); });
after(async () => {
  if (!instance) return;
  instance.server.closeAllConnections();
  await new Promise(resolve => instance.server.close(resolve));
});

async function request(path, options) {
  const response = await fetch(instance.origin + path, options);
  assert.match(response.headers.get("content-type") ?? "", /^application\/json/);
  return { status: response.status, body: await response.json() };
}

const post = body => ({ method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
const quote = items => request("/api/cart/quote", post({ items }));

test("API-01 validates both catalog pages and item schema", async () => {
  const first = await request("/api/catalog");
  const second = await request("/api/catalog?page=2");
  assert.deepEqual([first.status, second.status], [200, 200]);
  assert.deepEqual([first.body.nextPage, second.body.nextPage], [2, null]);
  const items = [...first.body.items, ...second.body.items];
  assert.equal(items.length, 5);
  for (const item of items) {
    assert.equal(typeof item.sku, "string");
    assert.equal(typeof item.name, "string");
    assert.ok(Number.isInteger(item.priceCents) && item.priceCents > 0);
    assert.ok(Number.isInteger(item.stock) && item.stock >= 0);
  }
});

test("API-02 calculates a quote in integer cents and accepts an empty cart", async () => {
  assert.deepEqual(await quote([{ sku: " mug-101 ", quantity: 2 }, { sku: "PEN-102", quantity: 1 }]), {
    status: 200,
    body: { lines: [
      { sku: "MUG-101", quantity: 2, unitCents: 1299, lineCents: 2598 },
      { sku: "PEN-102", quantity: 1, unitCents: 350, lineCents: 350 }
    ], itemCount: 3, subtotalCents: 2948 }
  });
  assert.deepEqual((await quote([])).body, { lines: [], itemCount: 0, subtotalCents: 0 });
});

test("API-03 rejects invalid, unknown, duplicate and overstock quantities", async () => {
  const cases = [
    [[{ sku: "MUG-101", quantity: 0 }], 400, "INVALID_ITEM"],
    [[{ sku: "MUG-101", quantity: 1.5 }], 400, "INVALID_ITEM"],
    [[{ sku: "GONE-101", quantity: 1 }], 404, "UNKNOWN_SKU"],
    [[{ sku: "NOTE-104", quantity: 1 }], 409, "INSUFFICIENT_STOCK"],
    [[{ sku: "BAG-103", quantity: 3 }], 409, "INSUFFICIENT_STOCK"],
    [[{ sku: "BAG-103", quantity: 1 }, { sku: " bag-103 ", quantity: 1 }], 400, "DUPLICATE_ITEM"]
  ];
  for (const [items, status, error] of cases) assert.deepEqual(await quote(items), { status, body: { error } });
});

test("API-04 rejects wrong media type, malformed JSON and unknown pages", async () => {
  assert.equal((await request("/api/cart/quote", { method: "POST", body: "{}" })).status, 415);
  const invalid = await request("/api/cart/quote", {
    method: "POST", headers: { "content-type": "application/json" }, body: "{"
  });
  assert.deepEqual(invalid, { status: 400, body: { error: "INVALID_JSON" } });
  assert.equal((await request("/api/catalog?page=3")).status, 400);
  assert.equal((await request("/missing")).status, 404);
});

test("API-05 oversized body returns a structured error", async () => {
  const response = await request("/api/cart/quote", post({ large: "x".repeat(4600) }));
  assert.deepEqual(response, { status: 413, body: { error: "BODY_TOO_LARGE" } });
});
