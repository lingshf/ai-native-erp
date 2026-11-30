// TORD-09 evidence seed (fictional data, D446 exception; not product code). Runs after seed-trade.mjs.
// Adds INVENTORY account 1310, stock product STOCK-A and service SERVICE, then saves purchase order
// PO-STOCK (STOCK-A 5 × 12.00) with no stock on hand: saving an order checks no stock (D676).
// Usage: node seed-tord09.mjs <address> <yyyy-mm-dd>

const [address, day] = process.argv.slice(2);
if (!address || !/^\d{4}-\d{2}-\d{2}$/u.test(day ?? "")) {
  throw new Error("usage: seed-tord09.mjs <address> <day>");
}
const year = day.slice(0, 4);
const span = { from: `${year}-01-01`, to: `${year}-12-31` };

/**
 * @param {string} path
 * @param {unknown} body
 */
async function post(path, body) {
  const response = await fetch(new URL(path, address), {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  const result = await response.json();
  if (!response.ok) throw new Error(`POST ${path}: ${response.status} ${JSON.stringify(result)}`);
  return result;
}

/**
 * @param {string} code
 * @param {Record<string, unknown>} data
 */
function saveProduct(code, data) {
  return post("/api/v1/trade/tradeProduct", {
    company: "DEFAULT",
    code,
    active: true,
    expectedRevision: 0,
    kind: "tradeProduct",
    data: {
      name: `虚构 ${code}`,
      ...span,
      expenseAccount: null,
      inventoryAccount: null,
      cogsAccount: null,
      allowedTaxCodes: ["VAT"],
      defaultDimensions: {},
      ...data,
    },
  });
}

await post("/api/v1/accounts", {
  company: "DEFAULT",
  revision: 0,
  code: "1310",
  name: "虚构 存货 / Inventory",
  category: "ASSET",
  reportGroup: "inventory",
  controlModule: "INVENTORY",
  purpose: "control",
  normalSide: "DEBIT",
  contraOf: null,
  active: true,
  manualAllowed: false,
});
await saveProduct("STOCK-A", {
  type: "stock",
  revenueAccount: "4000",
  inventoryAccount: "1310",
  cogsAccount: "5000",
});
await saveProduct("SERVICE", { type: "service", revenueAccount: "4000" });
const order = await post("/api/v1/trade/orders", {
  company: "DEFAULT",
  orderId: "PO-STOCK",
  side: "AP",
  party: "PARTY",
  currency: "CNY",
  orderDate: day,
  priceIncludesTax: false,
  rounding: "line",
  lines: [
    {
      lineId: "L1",
      product: "STOCK-A",
      taxCode: "VAT",
      quantity: "5",
      unitPrice: "12",
      discountPercent: "0",
      taxableCharge: "0",
    },
  ],
});
console.log(`seed-tord09 ok order=${order.orderId} lines=${JSON.stringify(order.lines)}`);
