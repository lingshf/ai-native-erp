// Demo v0.41.0 单据预置（虚构数据）：在 seed-trade.mjs 之后，通过真实 HTTP API 保存 AI-14..AI-25 场景要解读的单据，
// 并把场景需要的标识写入 <seedIdsFile>（JSON），由 capture 读取。写入属于 runner，不在 capture 里。
// 业务规则见 trade-inventory-lines.ts：采购行需费用/库存商品，销售行需服务/库存商品；库存商品必须带 revenue/inventory/cogs/shrinkage/overage 五个科目（trade-master-product.ts requiredProductAccounts），其中 1310 是 prepare.mjs 建的 INVENTORY 控制科目。
// 用法：node docs/demo/v0.41.0/scripts/seed-docs.mjs http://127.0.0.1:4474 2026-12-07 <seedIdsFile>
import { randomUUID } from "node:crypto";
import { writeFile } from "node:fs/promises";

const [address, day, seedIdsFile] = process.argv.slice(2);
if (!address || !day || !seedIdsFile) throw new Error("usage: seed-docs.mjs <address> <yyyy-mm-dd> <seedIdsFile>");
const span = { from: `${day.slice(0, 4)}-01-01`, to: `${day.slice(0, 4)}-12-31` };
const STOCK_ACCOUNT = "1310";

async function send(method, path, body) {
  const response = await fetch(new URL(path, address), {
    method,
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  const result = await response.json();
  if (!response.ok) throw new Error(`${method} ${path}: ${response.status} ${JSON.stringify(result)}`);
  return result;
}

const product = (code, data) =>
  send("POST", "/api/v1/trade/tradeProduct", {
    company: "DEFAULT",
    code,
    active: true,
    expectedRevision: 0,
    kind: "tradeProduct",
    data: { name: `虚构 ${code}`, ...span, allowedTaxCodes: ["VAT"], defaultDimensions: {}, ...data },
  });

const line = (lineId, productCode, quantity, unitPrice) => ({
  lineId,
  product: productCode,
  taxCode: "VAT",
  quantity,
  unitPrice,
  discountPercent: "0",
  taxableCharge: "0",
});

/** Previews, then posts an invoice; returns the posted journal ids and the document id (the adjustment scene's source). */
async function invoice(side, party, externalInvoice, productCode, quantity, unitPrice) {
  const command = {
    company: "DEFAULT",
    documentId: randomUUID(),
    side,
    party,
    externalInvoice,
    currency: "CNY",
    accountingDate: day,
    documentDate: day,
    taxDate: day,
    orderId: null,
    priceIncludesTax: false,
    rounding: "line",
    headerDimensions: {},
    matchingException: null,
    lines: [{ ...line("L1", productCode, quantity, unitPrice), orderLineId: null, dimensions: {} }],
  };
  const preview = await send("POST", "/api/v1/trade/invoices/preview", command);
  const receipt = await send("POST", "/api/v1/trade/invoices", {
    command,
    fingerprint: preview.fingerprint,
    idempotencyKey: randomUUID(),
    confirmation: "POST",
  });
  console.log("posted", side, externalInvoice);
  return { journalIds: receipt.journalIds, documentId: command.documentId };
}

const stockProduct = "STOCK";
await product(stockProduct, {
  type: "stock",
  expenseAccount: null,
  revenueAccount: "4000",
  inventoryAccount: STOCK_ACCOUNT,
  cogsAccount: "5000",
  shrinkageAccount: "5000",
  overageAccount: "4000",
});
await product("SERVICE", { type: "service", revenueAccount: "4000", expenseAccount: null });

// Buy 5 and sell 3: the item then has a receipt, an issue and a remaining cost layer (the AI-15 scene).
const {
  journalIds: [journalId],
} = await invoice("AP", "PARTY", "AP-STOCK34", stockProduct, "5", "10");
await invoice("AR", "PARTY2", "AR-STOCK34", stockProduct, "3", "30");

// v0.37.0: AR service invoices of 10 x 100.00. AR-ADJ37 is the credit adjustment's source (scene 47, original line L1); with AR-LEDGER37A/B and the sales above, revenue account 4000 has at least four lines, so the ledger answer (AI-25) quotes only the first three (scene 48).
const adjustment = await invoice("AR", "PARTY2", "AR-ADJ37", "SERVICE", "10", "100");
await invoice("AR", "PARTY2", "AR-LEDGER37A", "SERVICE", "10", "100");
await invoice("AR", "PARTY2", "AR-LEDGER37B", "SERVICE", "10", "100");

const orderId = "PO-DEMO35";
await send("POST", "/api/v1/trade/orders", {
  company: "DEFAULT",
  orderId,
  side: "AP",
  party: "PARTY",
  currency: "CNY",
  orderDate: day,
  priceIncludesTax: false,
  rounding: "line",
  lines: [line("OL1", "EXPENSE", "10", "10"), line("OL2", "EXPENSE", "4", "25")],
});
console.log("saved order", orderId);

const validUntil = new Date(Date.parse(`${day}T00:00:00Z`) + 30 * 86_400_000).toISOString().slice(0, 10);
const quoteId = "QT-DEMO35";
await send("POST", "/api/v1/trade/quotes", {
  company: "DEFAULT",
  quoteId,
  party: "PARTY2",
  currency: "CNY",
  quoteDate: day,
  validUntil,
  priceIncludesTax: false,
  rounding: "line",
  lines: [line("QL1", "SERVICE", "2", "100"), line("QL2", "SERVICE", "1", "50")],
});
console.log("saved quote", quoteId);

// v0.39.0 (scene 52, AI-26): a cash service with receive posting rules on the built-in accounts 1000 / 4000, and one confirmed cash receipt of 1000.00 (previewed, then confirmed, as the events page does).
const eventRef = "AI26-DEMO";
await send("POST", "/api/v1/services", {
  company: "DEFAULT",
  value: { code: "SVC-DEMO", name: "虚构 SVC-DEMO", group: "G", active: true, revision: 0, dimensions: {} },
});
for (const [meaning, account] of [["cash", "1000"], ["offset", "4000"]])
  await send("POST", "/api/v1/posting-rules", {
    company: "DEFAULT",
    value: { code: `RECEIVE-${meaning}`.toUpperCase(), revision: 0, active: true, direction: "receive", meaning, objectScope: "all", objectCode: "*", partyScope: "all", partyCode: "*", account, dimensions: {}, ...span },
  });
const eventBody = {
  company: "DEFAULT",
  event: { id: randomUUID(), date: day, sourceRef: eventRef, memo: "虚构收款", operation: "cash_service", direction: "receive", service: "SVC-DEMO", party: null, currency: "CNY", amount: "1000.00", dimensions: {} },
};
const eventPreview = await send("POST", "/api/v1/events/preview", eventBody);
await send("POST", "/api/v1/events/confirm", { ...eventBody, fingerprint: eventPreview.fingerprint, idempotencyKey: randomUUID(), confirmation: "POST" });
console.log("confirmed event", eventRef);

// v0.39.0 (scene 53, AI-28): JPY spot quoted per 100, two versions of one day (5.00 corrected by 5.10), so v1 and v2 rows exist.
const fxFrom = `${day.slice(0, 4)}-03-10`;
await send("POST", "/api/v1/companies/DEFAULT/currencies", { code: "JPY", scale: 0 });
for (const rate of ["5.00", "5.10"])
  await send("POST", "/api/v1/companies/DEFAULT/fx-rates", { type: "spot", currency: "JPY", validFrom: fxFrom, rate, factor: 100, note: "" });
console.log("saved JPY rates", fxFrom);

// v0.39.0 (scene 56, AI-29): two dimension definitions, so the dimensions page lists two rows with a ✦ each.
for (const code of ["DEPT", "COST"])
  await send("POST", "/api/v1/dimensions", { company: "DEFAULT", config: { kind: "dimension", code, name: `虚构 ${code}`, revision: 0, active: true, ...span } });
console.log("saved dimensions DEPT, COST");

// v0.41.0 (scenes 68-69, AI-31): payment terms that allow no partial discount, beside seed-trade.mjs's N30 (which allows it), so /trade lists two payment-terms rows.
await send("POST", "/api/v1/trade/tradeTerms", { company: "DEFAULT", code: "N10W", active: true, expectedRevision: 0, kind: "tradeTerms", data: { name: "虚构 N10W", ...span, dueDays: 30, discountDays: 10, discountPercent: "2", allowPartialDiscount: false } });
console.log("saved payment terms N10W");

const seeded = {
  termsWhole: "N10W",
  termsPartial: "N30",
  day,
  dimensions: ["DEPT", "COST"],
  journalId,
  stockAccount: STOCK_ACCOUNT,
  stockProduct,
  orderId,
  quoteId,
  validUntil,
  invoices: ["AP-DEMO", "AP-DEMO2", "AP-STOCK34", "AR-STOCK34", "AR-ADJ37", "AR-LEDGER37A", "AR-LEDGER37B"],
  settlementParty: "PARTY2",
  settlementInvoice: "AR-STOCK34",
  adjustmentSource: adjustment.documentId,
  ledgerAccount: "4000",
  eventRef,
  fxCurrency: "JPY",
  fxFrom,
  builtinAccount: "1000",
  otherAccount: "1200",
};
await writeFile(seedIdsFile, `${JSON.stringify(seeded, null, 2)}\n`);
