const select = selector => document.querySelector(selector);
const products = new Map();
const catalogList = select("#products");
const more = select("#more");
const cartList = select("#cart-lines");
const money = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
let nextPage = 1;
let quantities = new Map();
let busy = false;

function button(label, action, disabled = false) {
  const element = document.createElement("button");
  element.type = "button";
  element.textContent = label;
  element.disabled = disabled;
  element.addEventListener("click", action);
  return element;
}

async function loadPage() {
  more.disabled = true;
  select("#catalog-status").textContent = "Loading products";
  try {
    const response = await fetch("/api/catalog?page=" + nextPage);
    if (!response.ok) throw new Error("Catalog request failed");
    const page = await response.json();
    for (const item of page.items) {
      const sku = item.sku.trim().toUpperCase();
      if (!products.has(sku)) products.set(sku, { ...item, sku });
      const card = document.createElement("li");
      card.dataset.sku = item.sku;
      card.dataset.stock = String(item.stock);
      const title = document.createElement("strong");
      title.textContent = item.name;
      card.append(title, money.format(item.priceCents / 100),
        button(item.stock ? "Add " + item.name : "Out of stock", () => change(sku, 1), !item.stock));
      catalogList.append(card);
    }
    nextPage = page.nextPage;
    select("#catalog-status").textContent = nextPage ? "Page 1 loaded" : "All products loaded";
    more.hidden = nextPage === null;
  } catch (error) {
    select("#catalog-status").textContent = error.message;
    more.textContent = "Retry loading products";
  } finally {
    more.disabled = nextPage === null;
  }
}

function renderCart(result) {
  cartList.replaceChildren();
  for (const line of result.lines) {
    const name = products.get(line.sku).name;
    const row = document.createElement("li");
    row.dataset.sku = line.sku;
    row.append(name + " × " + line.quantity, money.format(line.lineCents / 100),
      button("Increase " + name, () => change(line.sku, 1)),
      button("Decrease " + name, () => change(line.sku, -1)));
    cartList.append(row);
  }
  select("#cart-count").value = String(result.itemCount);
  select("#cart-subtotal").value = money.format(result.subtotalCents / 100);
}

async function change(sku, delta) {
  if (busy) return;
  busy = true;
  const error = select("#cart-error");
  error.hidden = true;
  const status = select("#cart-status");
  status.textContent = "Updating cart";
  const candidate = new Map(quantities);
  const quantity = (candidate.get(sku) ?? 0) + delta;
  if (quantity > 0) candidate.set(sku, quantity);
  else candidate.delete(sku);
  try {
    const response = await fetch("/api/cart/quote", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ items: [...candidate].map(([sku, quantity]) => ({ sku, quantity })) })
    });
    const result = await response.json();
    if (!response.ok) {
      throw new Error(result.error === "INSUFFICIENT_STOCK" ? "Requested quantity exceeds stock." : "Cart request failed.");
    }
    quantities = candidate;
    renderCart(result);
    status.textContent = "Cart updated";
  } catch (failure) {
    error.textContent = failure.message;
    error.hidden = false;
    status.textContent = "Cart update failed";
  } finally {
    busy = false;
  }
}

function start() {
  select("#review").hidden = true;
  select("#catalog").hidden = false;
  select("#cart").hidden = false;
  void loadPage();
}

more.addEventListener("click", loadPage);
select("#approve").addEventListener("click", start);
if (new URLSearchParams(location.search).has("review")) select("#review").hidden = false;
else start();
