import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { auditCatalog, rawCatalog } from "./catalog.mjs";

const { products } = auditCatalog(rawCatalog);
const bySku = new Map(products.map(product => [product.sku, product]));
const batches = [[products[0], products[1]], [{ ...products[0], sku: " mug-101 " }, products[2], products[3]]];
const staticFiles = new Map([
  ["/", ["index.html", "text/html; charset=utf-8"]],
  ["/shop.js", ["shop.js", "text/javascript; charset=utf-8"]],
  ["/shop.css", ["shop.css", "text/css; charset=utf-8"]]
]);

function json(response, status, value) {
  response.writeHead(status, { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" });
  response.end(JSON.stringify(value));
}

async function readJson(request) {
  let body = "";
  for await (const chunk of request.setEncoding("utf8")) {
    body += chunk;
    if (Buffer.byteLength(body) > 4096) return { error: [413, "BODY_TOO_LARGE"] };
  }
  try { return { body: JSON.parse(body) }; }
  catch (error) {
    if (!(error instanceof SyntaxError)) throw error;
    return { error: [400, "INVALID_JSON"] };
  }
}

function quote(items) {
  if (!Array.isArray(items) || items.length > products.length) return { error: [400, "INVALID_ITEMS"] };
  const seen = new Set();
  const lines = [];
  for (const item of items) {
    if (typeof item?.sku !== "string" || !Number.isInteger(item.quantity) || item.quantity < 1) {
      return { error: [400, "INVALID_ITEM"] };
    }
    const sku = item.sku.trim().toUpperCase();
    if (seen.has(sku)) return { error: [400, "DUPLICATE_ITEM"] };
    const product = bySku.get(sku);
    if (!product) return { error: [404, "UNKNOWN_SKU"] };
    if (item.quantity > product.stock) return { error: [409, "INSUFFICIENT_STOCK"] };
    seen.add(sku);
    lines.push({ sku, quantity: item.quantity, unitCents: product.priceCents, lineCents: product.priceCents * item.quantity });
  }
  return {
    lines,
    itemCount: lines.reduce((sum, line) => sum + line.quantity, 0),
    subtotalCents: lines.reduce((sum, line) => sum + line.lineCents, 0)
  };
}

async function handle(request, response) {
  const url = new URL(request.url, "http://127.0.0.1");
  if (request.method === "GET" && url.pathname === "/health") return json(response, 200, { status: "ok" });
  if (request.method === "GET" && url.pathname === "/api/catalog") {
    const page = url.searchParams.get("page") ?? "1";
    if (!["1", "2"].includes(page)) return json(response, 400, { error: "INVALID_PAGE" });
    const second = page === "2";
    if (second) await new Promise(resolve => setTimeout(resolve, 160));
    return json(response, 200, { items: batches[Number(page) - 1], nextPage: second ? null : 2 });
  }
  if (request.method === "POST" && url.pathname === "/api/cart/quote") {
    if (request.headers["content-type"]?.split(";")[0].trim().toLowerCase() !== "application/json") {
      request.resume();
      return json(response, 415, { error: "UNSUPPORTED_MEDIA_TYPE" });
    }
    const parsed = await readJson(request);
    const result = parsed.error ? parsed : quote(parsed.body?.items);
    return result.error ? json(response, result.error[0], { error: result.error[1] }) : json(response, 200, result);
  }
  if (request.method === "GET" && staticFiles.has(url.pathname)) {
    const [name, type] = staticFiles.get(url.pathname);
    const bytes = await readFile(new URL("public/" + name, import.meta.url));
    response.writeHead(200, { "content-type": type, "cache-control": "no-store" });
    response.end(bytes);
    return;
  }
  return json(response, 404, { error: "NOT_FOUND" });
}

export async function startServer(port = 0) {
  const server = createServer((request, response) => {
    handle(request, response).catch(error => {
      console.error("Demo request failed:", error.message);
      if (response.headersSent) response.destroy();
      else json(response, 500, { error: "INTERNAL_ERROR" });
    });
  });
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(port, "127.0.0.1", resolve);
  });
  return { server, origin: "http://127.0.0.1:" + server.address().port };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { origin } = await startServer(Number(process.env.PORT ?? 4173));
  console.log("Commerce demo: " + origin);
}
