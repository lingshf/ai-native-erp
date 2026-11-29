// INV-07 evidence seed (fictional data, D446 exception; not product code). Runs after seed-trade.mjs.
// Adds INVENTORY account 1310, stock product STOCK-A and service SERVICE, posts AP-STOCK (10 × 10)
// and AR-STOCK (1 × 15), then asserts over HTTP the three rejections the pages must explain.
// Usage: node seed-inv07.mjs <address> <yyyy-mm-dd>
import { randomUUID } from "node:crypto";

const [address, day] = process.argv.slice(2);
if (!address || !/^\d{4}-\d{2}-\d{2}$/u.test(day ?? "")) throw new Error("usage: seed-inv07.mjs <address> <day>");
const year = day.slice(0, 4);
const span = { from: `${year}-01-01`, to: `${year}-12-31` };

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

await send("POST", "/api/v1/accounts", {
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
const product = (code, data) =>
  send("POST", "/api/v1/trade/tradeProduct", {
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
await product("STOCK-A", { type: "stock", revenueAccount: "4000", inventoryAccount: "1310", cogsAccount: "5000" });
await product("SERVICE", { type: "service", revenueAccount: "4000" });

const line = (lineId, code, quantity, unitPrice) => ({
  lineId,
  product: code,
  taxCode: "VAT",
  quantity,
  unitPrice,
  discountPercent: "0",
  taxableCharge: "0",
  orderLineId: null,
  dimensions: {},
});
const command = (side, external, lines, date = day) => ({
  company: "DEFAULT",
  documentId: randomUUID(),
  side,
  party: "PARTY",
  externalInvoice: external,
  currency: "CNY",
  accountingDate: date,
  documentDate: date,
  taxDate: date,
  orderId: null,
  priceIncludesTax: false,
  rounding: "line",
  headerDimensions: {},
  matchingException: null,
  lines,
});
async function post(invoice) {
  const preview = await send("POST", "/api/v1/trade/invoices/preview", invoice);
  const posted = await send("POST", "/api/v1/trade/invoices", {
    command: invoice,
    fingerprint: preview.fingerprint,
    idempotencyKey: randomUUID(),
    confirmation: "POST",
  });
  console.log("posted", invoice.externalInvoice, invoice.documentId, JSON.stringify(posted.inventory));
  return posted;
}
const receipt = command("AP", "AP-STOCK", [line("L1", "STOCK-A", "10", "10")]);
const receiptPosted = await post(receipt);
must(receiptPosted.inventory?.lines?.[0]?.cost === 10000, "AP-STOCK receipt cost must be 100.00");
const issue = command("AR", "AR-STOCK", [line("L1", "STOCK-A", "1", "15")]);
const issuePosted = await post(issue);
must(issuePosted.inventory?.lines?.[0]?.cost === 1000, "AR-STOCK issue cost must be 10.00");

function rejected(name, reply, reason, path) {
  const field = reply.body.fieldErrors?.[0]?.path;
  must(
    reply.status === 400 && reply.body.params?.reason === reason && (path === undefined || field === path),
    `${name}: ${JSON.stringify(reply)}`,
  );
  console.log(`api-assert ${name}: ${reply.status} ${reason} path=${field} params=${JSON.stringify(reply.body.params)}`);
}
const preview = (invoice) => call("POST", "/api/v1/trade/invoices/preview", invoice);
rejected("insufficient", await preview(command("AR", "AR-X", [line("L1", "STOCK-A", "999", "8")])), "INSUFFICIENT_STOCK", "lines.0.quantity");
rejected(
  "date-order",
  await preview(command("AR", "AR-Y", [line("L1", "STOCK-A", "2", "8")], `${day.slice(0, 7)}-01`)),
  "INVENTORY_DATE_ORDER",
  "accountingDate",
);
const items = await send("GET", "/api/v1/trade/open-items?company=DEFAULT&limit=100");
const item = items.items.find((row) => row.itemId === receipt.documentId);
must(item, `open item for AP-STOCK missing: ${JSON.stringify(items.items.map((row) => row.itemId))}`);
const cancel = await call("POST", "/api/v1/trade/actions/preview", {
  company: "DEFAULT",
  actionId: randomUUID(),
  accountingDate: day,
  documentDate: day,
  taxDate: day,
  kind: "cancel",
  itemId: receipt.documentId,
  revision: item.revision,
  relatedRevision: null,
  reason: "Fictional cancellation",
});
rejected("cancel-order", cancel, "INVENTORY_CANCEL_ORDER");
must(String(cancel.body.params.laterDocuments).includes(issue.documentId), "cancel-order must name AR-STOCK");
console.log(`seed-inv07 ok receipt=${receipt.documentId} issue=${issue.documentId}`);
