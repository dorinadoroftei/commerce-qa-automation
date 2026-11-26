import { test } from "node:test";
import assert from "node:assert/strict";
import { auditCatalog, rawCatalog } from "../../app/catalog.mjs";

test("DQ-01 normalizes SKU and keeps first valid occurrence", () => {
  const { products, issues } = auditCatalog(rawCatalog);
  assert.deepEqual(products.map(row => row.sku), ["MUG-101", "PEN-102", "BAG-103", "NOTE-104"]);
  assert.equal(products[0].name, "Morning mug");
  assert.deepEqual(issues[0], { row: 3, code: "DUPLICATE_SKU", fields: ["sku"] });
});

test("DQ-02 reports invalid fields with the original row number", () => {
  const { issues } = auditCatalog(rawCatalog);
  assert.deepEqual(issues.slice(1), [
    { row: 6, code: "INVALID_FIELDS", fields: ["name"] },
    { row: 7, code: "INVALID_FIELDS", fields: ["priceCents"] }
  ]);
  assert.deepEqual(auditCatalog([null]).issues[0].fields, ["sku", "name", "priceCents", "stock"]);
});

test("DQ-03 invalid rows do not reserve a SKU; zero inventory is valid", () => {
  const { products, issues } = auditCatalog([
    { sku: "SKU-25", name: "Box", priceCents: 0, stock: 0 },
    { sku: " sku-25 ", name: " Box ", priceCents: 250, stock: 0 }
  ]);
  assert.deepEqual(products, [{ sku: "SKU-25", name: "Box", priceCents: 250, stock: 0 }]);
  assert.equal(issues.length, 1);
});
