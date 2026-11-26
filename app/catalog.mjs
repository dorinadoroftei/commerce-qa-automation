export const rawCatalog = [
  { sku: "MUG-101", name: "Morning mug", priceCents: 1299, stock: 4 },
  { sku: "PEN-102", name: "Blue pen", priceCents: 350, stock: 5 },
  { sku: " mug-101 ", name: "Morning mug (duplicate listing)", priceCents: 1299, stock: 4 },
  { sku: "BAG-103", name: "Cotton tote", priceCents: 1875, stock: 2 },
  { sku: "NOTE-104", name: "Grid notebook", priceCents: 620, stock: 0 },
  { sku: "BAD-105", name: "", priceCents: 890, stock: 1 },
  { sku: "BAD-106", name: "Broken price row", priceCents: -1, stock: 3 }
];

export function auditCatalog(rows) {
  const products = [];
  const issues = [];
  const seen = new Set();
  rows.forEach((row, index) => {
    const sku = typeof row?.sku === "string" ? row.sku.trim().toUpperCase() : "";
    const name = typeof row?.name === "string" ? row.name.trim() : "";
    const fields = [];
    if (!/^[A-Z]+-\d+$/.test(sku)) fields.push("sku");
    if (!name) fields.push("name");
    if (!Number.isSafeInteger(row?.priceCents) || row.priceCents < 1 || row.priceCents > 1000000) fields.push("priceCents");
    if (!Number.isSafeInteger(row?.stock) || row.stock < 0 || row.stock > 1000) fields.push("stock");
    if (fields.length) {
      issues.push({ row: index + 1, code: "INVALID_FIELDS", fields });
      return;
    }
    if (seen.has(sku)) {
      issues.push({ row: index + 1, code: "DUPLICATE_SKU", fields: ["sku"] });
      return;
    }
    seen.add(sku);
    products.push({ sku, name, priceCents: row.priceCents, stock: row.stock });
  });
  return { products, issues };
}
