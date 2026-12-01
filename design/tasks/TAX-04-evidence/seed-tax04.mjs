// TAX-04 evidence seed (fictional data, D446 exception; not product code). Runs after seed-trade.mjs,
// whose purchase invoices leave input tax in the month of <day>. Adds the TAX control liability 2170,
// saves the tax settlement settings (2170 / cash 1000) and confirms that month's statement, so the
// page shows a position, a history row and a cancellable event.
// Usage: node seed-tax04.mjs <address> <yyyy-mm-dd>
import { randomUUID } from "node:crypto";

const [address, day] = process.argv.slice(2);
if (!address || !/^\d{4}-\d{2}-\d{2}$/u.test(day ?? "")) {
  throw new Error("usage: seed-tax04.mjs <address> <day>");
}
const company = "DEFAULT";
const taxPeriod = day.slice(0, 7);
const [year, month] = taxPeriod.split("-").map(Number);
const lastDay = new Date(Date.UTC(year, month, 0)).toISOString().slice(0, 10);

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

await post("/api/v1/accounts", {
  company,
  revision: 0,
  code: "2170",
  name: "虚构 应交税费结转 / Tax settlement",
  category: "LIABILITY",
  reportGroup: "taxLiabilities",
  controlModule: "TAX",
  purpose: "control",
  normalSide: "CREDIT",
  contraOf: null,
  active: true,
  manualAllowed: false,
});
await post("/api/v1/tax-settlements/settings", {
  company,
  settlementAccount: "2170",
  paymentAccount: "1000",
});
const statement = { company, taxPeriod, accountingDate: lastDay };
const preview = await post("/api/v1/tax-settlements/preview", statement);
const confirmed = await post("/api/v1/tax-settlements/confirm", {
  ...statement,
  fingerprint: preview.fingerprint,
  idempotencyKey: randomUUID(),
});
console.log(`seed-tax04 ok period=${taxPeriod} result=${JSON.stringify(confirmed)}`);
