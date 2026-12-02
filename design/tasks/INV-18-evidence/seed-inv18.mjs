// INV-18 evidence seed (fictional data, D446 exception; not product code). Runs after seed-trade.mjs.
// Adds INVENTORY account 1310 and stock products STOCK-A / STOCK-B (shrinkage 5000, overage 4000),
// receives AP-STOCK (A 10 × 12, B 5 × 8), then over the real HTTP API:
//   SC-000001 posted (A counted 9);
//   later on A: sale AR-LATER (2), its physical return credit (1), SC-000002 posted (A counted 7);
//   SC-000003 submitted (A 6 shortage, B 6 surplus) for the detail and the approve dialog;
//   SC-000004 rejected.
// Cancelling SC-000001 is then refused with all three later lists, which the seed asserts.
// Usage: node seed-inv18.mjs <address> <yyyy-mm-dd>
import { randomUUID } from "node:crypto";

const [address, day] = process.argv.slice(2);
if (!address || !/^\d{4}-\d{2}-\d{2}$/u.test(day ?? "")) throw new Error("usage: seed-inv18.mjs <address> <day>");
const year = day.slice(0, 4);
const company = "DEFAULT";
const COUNTS = "/api/v1/trade/inventory-counts";

async function call(method, path, body) {
  const response = await fetch(new URL(path, address), {
    method,
    headers: body === undefined ? {} : { "content-type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: response.status, body: await response.json() };
}
async function send(method, path, body) {
  const reply = await call(method, path, body);
  if (reply.status >= 400) throw new Error(`${method} ${path}: ${reply.status} ${JSON.stringify(reply.body)}`);
  return reply.body;
}
function must(ok, message) {
  if (!ok) throw new Error(message);
}
/** Preview, then confirm with its fingerprint (invoices and trade actions). */
async function confirmed(path, command) {
  const preview = await send("POST", `${path}/preview`, command);
  return send("POST", path, { command, fingerprint: preview.fingerprint, idempotencyKey: randomUUID(), confirmation: "POST" });
}

await send("POST", "/api/v1/accounts", {
  company,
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
for (const code of ["STOCK-A", "STOCK-B"])
  await send("POST", "/api/v1/trade/tradeProduct", {
    company,
    code,
    active: true,
    expectedRevision: 0,
    kind: "tradeProduct",
    data: {
      name: `虚构 ${code}`,
      from: `${year}-01-01`,
      to: `${year}-12-31`,
      type: "stock",
      revenueAccount: "4000",
      expenseAccount: null,
      inventoryAccount: "1310",
      cogsAccount: "5000",
      shrinkageAccount: "5000",
      overageAccount: "4000",
      allowedTaxCodes: ["VAT"],
      defaultDimensions: {},
    },
  });

const line = (lineId, product, quantity, unitPrice) => ({
  ...{ lineId, product, taxCode: "VAT", quantity, unitPrice },
  ...{ discountPercent: "0", taxableCharge: "0", orderLineId: null, dimensions: {} },
});
const invoice = (side, externalInvoice, lines) => ({
  ...{ company, documentId: randomUUID(), side, party: "PARTY", externalInvoice, currency: "CNY" },
  ...{ accountingDate: day, documentDate: day, taxDate: day, orderId: null, priceIncludesTax: false },
  ...{ rounding: "line", headerDimensions: {}, matchingException: null, lines },
});
const receipt = [line("L1", "STOCK-A", "10", "12"), line("L2", "STOCK-B", "5", "8")];
await confirmed("/api/v1/trade/invoices", invoice("AP", "AP-STOCK", receipt));

const submit = (countId, lines) =>
  send("POST", COUNTS, { company, countId, countDate: day, note: `虚构 ${countId}`, lines });
const counted = (product, countedQuantity) => ({ product, countedQuantity });
const approval = { company, accountingDate: day, acknowledgeSimulated: true };
async function approve(countId) {
  const preview = await send("POST", `${COUNTS}/${countId}/approve/preview`, approval);
  return send("POST", `${COUNTS}/${countId}/approve`, { ...approval, fingerprint: preview.fingerprint });
}
const stateOf = async (countId) => (await send("GET", `${COUNTS}/${countId}?company=${company}`)).state;

await submit("r3-first", [counted("STOCK-A", "9")]);
await approve("r3-first");
must((await stateOf("r3-first")) === "posted", "SC-000001 must post");

const sale = invoice("AR", "AR-LATER", [line("L1", "STOCK-A", "2", "20")]);
await confirmed("/api/v1/trade/invoices", sale);
const items = await send("GET", `/api/v1/trade/open-items?company=${company}&limit=100`);
const item = items.items.find((row) => row.itemId === sale.documentId);
must(item, "open item for AR-LATER missing");
await confirmed("/api/v1/trade/actions", {
  ...{ company, actionId: randomUUID(), accountingDate: day, documentDate: day, taxDate: day },
  ...{ kind: "credit", invoiceId: sale.documentId, revision: item.revision },
  lines: [{ sourceLineId: "L1", quantity: "1", movement: "return" }],
});
await submit("r3-later", [counted("STOCK-A", "7")]);
await approve("r3-later");
must((await stateOf("r3-later")) === "posted", "SC-000002 must post");

await submit("r3-pending", [counted("STOCK-A", "6"), counted("STOCK-B", "6")]);
await submit("r3-rejected", [counted("STOCK-B", "4")]);
await send("POST", `${COUNTS}/r3-rejected/reject`, { company, reason: "虚构：复盘数量不一致 / recount" });

const refused = await call("POST", `${COUNTS}/r3-first/cancel/preview`, { company, accountingDate: day });
const params = refused.body.params ?? {};
must(
  refused.status >= 400 &&
    params.reason === "INVENTORY_CANCEL_ORDER" &&
    ["laterDocuments", "laterCredits", "laterCounts"].every((key) => params[key]),
  `cancel SC-000001 must be refused with three later lists: ${JSON.stringify(refused)}`,
);
console.log(`api-assert cancel-order: ${refused.status} ${JSON.stringify(params)}`);
const list = await send("GET", `${COUNTS}?company=${company}`);
console.log(`seed-inv18 ok counts=${JSON.stringify(list.items.map((row) => [row.number, row.state]))}`);
