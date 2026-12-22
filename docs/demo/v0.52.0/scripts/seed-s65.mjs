// Demo v0.44.0 (S65) 预置（虚构数据）：通过真实 HTTP API 建立 FG-27 现金预测账套与 FG-26 银行对账单账套，
// 并把账套代码并入 <seedIdsFile>（JSON，先由 seed-docs.mjs 写出）。写入属于 runner，不在 capture 里。
// 为什么另建账套：现金预测的期初现金读该账套全部现金类科目，银行对账的 B_end 也读 1000，两者不能共用 DEFAULT；
// 银行场景 83-89 各自有状态且 zh、en 各跑一遍，所以每个场景、每种语言各用一个账套，从不同状态起步。
// 数字取自夹具：cash-forecast-fixture.ts（起算月 2026-03，期初现金 50,000.00）与 bank-textbook.ts（任务书 FG26 §7）。
// 用法：node docs/demo/v0.52.0/scripts/seed-s65.mjs http://127.0.0.1:6711 <seedIdsFile>
import { randomUUID } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";

const [address, seedIdsFile] = process.argv.slice(2);
if (!address || !seedIdsFile) throw new Error("usage: seed-s65.mjs <address> <seedIdsFile>");
const span = { from: "2026-01-01", to: "2026-12-31" };

async function call(method, path, body) {
  const response = await fetch(new URL(path, address), {
    method,
    headers: { "content-type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const result = await response.json();
  return { status: response.status, body: result };
}
async function send(method, path, body, status) {
  const reply = await call(method, path, body);
  if (status ? reply.status !== status : reply.status >= 300)
    throw new Error(`${method} ${path}: ${reply.status} ${JSON.stringify(reply.body)}`);
  return reply.body;
}

async function createCompany(code, name) {
  await send("POST", "/api/v1/companies", { code, name, currency: "CNY", scale: 2, year: 2026, closeMode: "monthly-teaching", sandbox: true }, 201);
}

/** A manual journal on cash 1000 against revenue 4000, posted through preview and confirm. */
async function voucher(company, date, minor, memo) {
  const digits = String(Math.abs(minor)).padStart(3, "0");
  const amount = `${digits.slice(0, -2)}.${digits.slice(-2)}`;
  const leg = (account, debit, credit) => ({ account, debit, credit, dimensions: {}, suspense: null });
  const draft = {
    id: randomUUID(),
    revision: 0,
    sourceRef: `FICTIONAL-S65-${randomUUID()}`,
    date,
    taxDate: date,
    memo,
    kind: "normal",
    operation: "journal",
    originalId: null,
    headerDimensions: {},
    lines: [minor > 0 ? leg("1000", amount, "") : leg("1000", "", amount), minor > 0 ? leg("4000", "", amount) : leg("4000", amount, "")],
  };
  const saved = await send("POST", "/api/v1/journals/drafts", { company, draft }, 201);
  const preview = await send("POST", "/api/v1/journals/preview", { company, draft: { ...draft, revision: saved.revision } });
  await send("POST", "/api/v1/journals/confirm", { company, draftId: draft.id, revision: saved.revision, fingerprint: preview.fingerprint, idempotencyKey: randomUUID(), confirmation: "POST" });
  return draft.id;
}

// ---- FG-27 现金预测账套 ----
const FORECAST = "FC27";
async function seedForecast() {
  await createCompany(FORECAST, "虚构 FG27 现金预测");
  for (const [code, category, reportGroup, controlModule] of [
    ["2100", "LIABILITY", "payables", "AP"],
    ["1250", "ASSET", "prepayments", "AP"],
    ["1300", "ASSET", "receivables", "AR"],
    ["2300", "LIABILITY", "otherLiabilities", "AR"],
    ["1400", "ASSET", "otherAssets", "TAX"],
    ["2200", "LIABILITY", "taxLiabilities", "TAX"],
  ])
    await send("POST", "/api/v1/accounts", { company: FORECAST, revision: 0, code, name: `虚构 ${code}`, category, reportGroup, controlModule, purpose: "control", normalSide: category === "ASSET" ? "DEBIT" : "CREDIT", contraOf: null, active: true, manualAllowed: false }, 201);
  for (const month of ["2026-01", "2026-02", "2026-03"]) {
    const periods = await send("GET", `/api/v1/periods?company=${FORECAST}&limit=100`);
    const revision = periods.items.find((period) => period.month === month).revision;
    await send("PUT", "/api/v1/periods", { company: FORECAST, month, revision, status: "open", reason: "Fictional demo", confirmed: true, modules: ["trade", "tax"] });
  }
  const trade = (kind, code, data) => send("POST", `/api/v1/trade/${kind}`, { company: FORECAST, code, active: true, expectedRevision: 0, kind, data: { name: `虚构 ${code}`, ...span, ...data } }, 201);
  const terms = (code, dueDays, discountDays) => trade("tradeTerms", code, { dueDays, discountDays, discountPercent: code === "N30" ? "1.5" : "1", allowPartialDiscount: true });
  await terms("N30", 30, 7);
  await terms("N5", 5, 2);
  await trade("taxCode", "VAT", { mode: "ordinary", rates: [{ id: "STANDARD", ...span, ratePercent: "13" }], deductiblePercent: "100", inputAccount: "1400", outputAccount: "2200" });
  for (const [code, side, controlAccount, advanceAccount] of [["PAY", "AP", "2100", "1250"], ["REC", "AR", "1300", "2300"]])
    await trade("tradeProfile", code, { side, controlAccount, advanceAccount, cashAccount: "1000", discountAccount: "4000" });
  const party = (code, role, apProfile, arProfile, termsCode) => trade("tradeParty", code, { role, apProfile, arProfile, terms: termsCode, allowedTaxCodes: ["VAT"], defaultDimensions: {} });
  await party("C1", "customer", null, "REC", "N30");
  await party("C5", "customer", null, "REC", "N5");
  await party("V1", "vendor", "PAY", null, "N30");
  await trade("tradeProduct", "RENT", { type: "expense", expenseAccount: "5000", revenueAccount: null, allowedTaxCodes: ["VAT"], defaultDimensions: {} });
  await trade("tradeProduct", "CONSULT", { type: "service", expenseAccount: null, revenueAccount: "4000", allowedTaxCodes: ["VAT"], defaultDimensions: {} });

  await voucher(FORECAST, "2026-02-01", 5_000_000, "FG27 opening cash");
  const invoice = async (side, partyCode, date, amounts) => {
    const command = {
      company: FORECAST,
      documentId: randomUUID(),
      side,
      party: partyCode,
      externalInvoice: `INV-${randomUUID().slice(0, 8)}`,
      currency: "CNY",
      accountingDate: date,
      documentDate: date,
      taxDate: date,
      orderId: null,
      priceIncludesTax: true,
      rounding: "line",
      headerDimensions: {},
      matchingException: null,
      lines: amounts.map((unitPrice, index) => ({ lineId: `L${index + 1}`, product: side === "AR" ? "CONSULT" : "RENT", taxCode: "VAT", quantity: "1", unitPrice, discountPercent: "0", taxableCharge: "0", orderLineId: null, dimensions: {} })),
    };
    const preview = await send("POST", "/api/v1/trade/invoices/preview", command);
    await send("POST", "/api/v1/trade/invoices", { command, fingerprint: preview.fingerprint, idempotencyKey: randomUUID(), confirmation: "POST" }, 201);
    return command.documentId;
  };
  const a = await invoice("AR", "C1", "2026-02-02", ["29000.00", "1000.00"]);
  await invoice("AR", "C1", "2026-02-09", ["20000.00"]);
  await invoice("AR", "C5", "2026-02-19", ["5000.00"]);
  await invoice("AP", "V1", "2026-02-04", ["60000.00"]);
  await invoice("AP", "V1", "2026-02-19", ["40000.00"]);
  const credit = { company: FORECAST, actionId: randomUUID(), accountingDate: "2026-02-20", documentDate: "2026-02-20", taxDate: "2026-02-20", kind: "credit", invoiceId: a, revision: 1, lines: [{ sourceLineId: "L2", quantity: "1" }] };
  const preview = await send("POST", "/api/v1/trade/actions/preview", credit);
  await send("POST", "/api/v1/trade/actions", { command: credit, fingerprint: preview.fingerprint, idempotencyKey: randomUUID(), confirmation: "POST" }, 201);
  console.log("seeded forecast company", FORECAST);
}

// ---- FG-26 银行对账单账套（任务书 §7） ----
const bankCsv = (...rows) => ["date,amount,reference,description,bank_ref", ...rows].join("\n");
const MARCH = {
  number: "2026-03",
  startDate: "2026-03-01",
  endDate: "2026-03-31",
  opening: "50000.00",
  closing: "58027.34",
  csv: bankCsv(
    "2026-03-03,12000.00,,Customer receipt,BR-01",
    "2026-03-05,-3500.00,,Supplier payment,BR-02",
    "2026-03-11,-800.00,INV-0311,Supplier invoice,BR-03",
    "2026-03-12,-800.00,,Supplier invoice,BR-04",
    "2026-03-20,-450.00,,Office rent,BR-05",
    "2026-03-31,-35.00,BANK FEE,Bank fee,BR-06",
    "2026-03-31,12.34,INTEREST,Interest,BR-07",
    "2026-03-28,1000.00,,Customer receipt,BR-08",
    "2026-03-31,600.00,,Customer receipt,BR-09",
  ),
};
const VOUCHERS = [
  ["B1", "2026-03-02", 1_200_000, "p-r1"],
  ["B2", "2026-03-05", -350_000, "p-p1"],
  ["B3", "2026-03-10", -80_000, "INV-0310"],
  ["B4", "2026-03-10", -80_000, "INV-0311"],
  ["B5", "2026-03-30", 200_000, "p-r2"],
  ["B6", "2026-03-31", -120_000, "p-p2"],
  ["B7", "2026-03-19", -45_000, "rent-03"],
  ["B8", "2026-03-21", -45_000, "rent-04"],
  ["B9", "2026-03-27", 99_999, "p-r3"],
  ["B10", "2026-04-02", 60_000, "p-r4"],
];
// 状态由低到高：empty（只有凭证）→ registered → imported（3 月已导入）→ autoMatched（自动匹配并把 L5 人工配 B7）→ matchedNoFee（自动匹配、L5→B7、L7 利息、L8 更正）→ matched（再加 L6 手续费）→ voided（导入后作废）
const LEVELS = ["empty", "registered", "imported", "autoMatched", "matchedNoFee", "matched", "voided"];

async function seedBank(code, level) {
  await createCompany(code, `虚构 FG26 银行对账 ${code}`);
  const entries = {};
  await voucher(code, "2026-01-15", 5_000_000, "brought forward");
  for (const [name, date, minor, memo] of VOUCHERS) entries[name] = await voucher(code, date, minor, memo);
  const at = (state) => LEVELS.indexOf(level) >= LEVELS.indexOf(state);
  if (!at("registered")) return {};
  const account = await send("POST", `/api/v1/companies/${code}/bank-accounts`, { commandKey: randomUUID(), accountCode: "1000", name: "Demo bank 1000" }, 201);
  if (!at("imported")) return { account: account.id };
  const form = { bankAccount: account.id, ...MARCH };
  const preview = await send("POST", `/api/v1/companies/${code}/bank-statements/preview`, form);
  const receipt = await send("POST", `/api/v1/companies/${code}/bank-statements`, { ...form, commandKey: randomUUID(), fingerprint: preview.fingerprint }, 201);
  const id = receipt.id ?? receipt.statementId;
  if (level === "voided") {
    await send("POST", `/api/v1/companies/${code}/bank-statements/${id}/void`, {});
    return { account: account.id, id };
  }
  if (!at("autoMatched")) return { account: account.id, id };
  await send("POST", `/api/v1/companies/${code}/bank-statements/${id}/auto-match`, {});
  await send("POST", `/api/v1/companies/${code}/bank-matches`, { statementId: id, lineNo: 5, entryId: entries.B7, journalLineNo: 1 }, 201);
  if (!at("matchedNoFee")) return { account: account.id, id };
  const adjust = async (ask) => {
    const request = { statementId: id, ...ask };
    const posted = await send("POST", `/api/v1/companies/${code}/bank-adjustments/preview`, request);
    await send("POST", `/api/v1/companies/${code}/bank-adjustments`, { ...request, commandKey: randomUUID(), fingerprint: posted.fingerprint, approve: true }, 201);
  };
  await adjust({ lineNo: 7, kind: "interest", counterAccount: "4000" });
  await adjust({ lineNo: 8, kind: "correction", counterAccount: "4000", voucher: { entryId: entries.B9, journalLineNo: 1 } });
  if (at("matched")) await adjust({ lineNo: 6, kind: "fee", counterAccount: "5000" });
  return { account: account.id, id };
}

// 每个场景、每种语言一个账套：scene → 起始状态。
const BANK_SCENES = { s83: "empty", s84: "registered", s85: "imported", s86: "autoMatched", s87: "matched", s88: "matchedNoFee", s89: "matched", s89v: "voided" };

async function main() {
  await seedForecast();
  const banks = {};
  const statements = {};
  for (const lang of ["ZH", "EN"])
    for (const [scene, level] of Object.entries(BANK_SCENES)) {
      const code = `BK${lang}${scene.slice(1).toUpperCase()}`;
      const made = await seedBank(code, level);
      (banks[lang.toLowerCase()] ??= {})[scene] = code;
      (statements[lang.toLowerCase()] ??= {})[scene] = made;
      console.log("seeded bank company", code, level);
    }
  const ids = JSON.parse(await readFile(seedIdsFile, "utf8"));
  await writeFile(seedIdsFile, `${JSON.stringify({ ...ids, forecastCompany: FORECAST, bankCompanies: banks, bankStatements: statements }, null, 2)}\n`);
}
await main();
