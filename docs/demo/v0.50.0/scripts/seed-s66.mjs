// Demo v0.44.0 (S66) 预置（虚构数据）：通过真实 HTTP API 建立 FG32-B 应计与自动冲回的账套，
// 并把账套代码与 id 并入 <seedIdsFile>（JSON，先由 seed-docs.mjs 与 seed-s65.mjs 写出）。写入属于 runner，不在 capture 里。
// 每个场景、每种语言各用一个账套（场景自己经界面确认应计、关账、开期，会改状态）：
//   ACP 成对路径（2026-01，次月已开放）  ACY 年末（2026-12 → 开 2027-01 → 自动冲回）
//   ACB 关账被应计拦住（2026-04 应计，2026-05 冻结）  ACA ✦ 入口（已有成对应计、一个摊销计划、应计凭证 id）
// 科目取自任务书 FG32-B §5 的夹具：电费 6610、应付费用 2241、应收利息 1132、利息收入 6111；摊销计划另用预付费用 1123 与费用 6602。
// 用法：node docs/demo/v0.50.0/scripts/seed-s66.mjs http://127.0.0.1:6711 <seedIdsFile>
import { randomUUID } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";

const [address, seedIdsFile] = process.argv.slice(2);
if (!address || !seedIdsFile) throw new Error("usage: seed-s66.mjs <address> <seedIdsFile>");

async function call(method, path, body) {
  const response = await fetch(new URL(path, address), {
    method,
    headers: { "content-type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: response.status, body: await response.json() };
}
async function send(method, path, body, status) {
  const reply = await call(method, path, body);
  if (status ? reply.status !== status : reply.status >= 300) throw new Error(`${method} ${path}: ${reply.status} ${JSON.stringify(reply.body)}`);
  return reply.body;
}

const ACCOUNTS = [
  ["6610", "电费 / Electricity", "EXPENSE", "operatingExpense"],
  ["2241", "应付费用 / Accrued expenses", "LIABILITY", "otherLiabilities"],
  ["1132", "应收利息 / Interest receivable", "ASSET", "otherAssets"],
  ["6111", "利息收入 / Interest income", "REVENUE", "otherRevenue"],
  ["1123", "预付费用 / Prepaid expenses", "ASSET", "prepayments"],
  ["6602", "摊销费用 / Amortisation expense", "EXPENSE", "operatingExpense"],
];

async function createCompany(code, name, closeMode) {
  await send("POST", "/api/v1/companies", { code, name, currency: "CNY", scale: 2, year: 2026, closeMode, sandbox: true }, 201);
  for (const [account, accountName, category, reportGroup] of ACCOUNTS)
    await send("POST", "/api/v1/accounts", { company: code, revision: 0, code: account, name: accountName, category, reportGroup, controlModule: null, purpose: "general", normalSide: category === "ASSET" || category === "EXPENSE" ? "DEBIT" : "CREDIT", contraOf: null, active: true, manualAllowed: true }, 201);
}

async function setPeriod(company, month, status) {
  const periods = await send("GET", `/api/v1/periods?company=${company}&limit=100`);
  const revision = periods.items.find((period) => period.month === month).revision;
  await send("PUT", "/api/v1/periods", { company, month, revision, status, reason: "Fictional demo", confirmed: true, modules: ["trade", "tax"] });
}

/** A manual journal debiting `debit` and crediting `credit` for `minor` cents, posted through preview and confirm. */
async function voucher(company, date, minor, memo, debit = "1000", credit = "4000") {
  const digits = String(minor).padStart(3, "0");
  const amount = `${digits.slice(0, -2)}.${digits.slice(-2)}`;
  const leg = (account, d, c) => ({ account, debit: d, credit: c, dimensions: {}, suspense: null });
  const draft = { id: randomUUID(), revision: 0, sourceRef: `FICTIONAL-S66-${randomUUID()}`, date, taxDate: date, memo, kind: "normal", operation: "journal", originalId: null, headerDimensions: {}, lines: [leg(debit, amount, ""), leg(credit, "", amount)] };
  const saved = await send("POST", "/api/v1/journals/drafts", { company, draft }, 201);
  const preview = await send("POST", "/api/v1/journals/preview", { company, draft: { ...draft, revision: saved.revision } });
  await send("POST", "/api/v1/journals/confirm", { company, draftId: draft.id, revision: saved.revision, fingerprint: preview.fingerprint, idempotencyKey: randomUUID(), confirmation: "POST" });
  return draft.id;
}

const EXPENSE = { kind: "expense", name: "1月电费 / January electricity", basis: "Meter reading, invoice not yet received", amountMinor: 120000, period: "2026-01", balanceAccount: "2241", plAccount: "6610" };

/** The accrual and schedule previews answer { status: "ok", preview: { fingerprint } }; anything else stops the seed here, not at a 400 on the create. */
function fingerprintOf(result, what) {
  if (result?.status !== "ok" || typeof result.preview?.fingerprint !== "string") throw new Error(`${what} preview was not ok: ${JSON.stringify(result).slice(0, 200)}`);
  return result.preview.fingerprint;
}

/** An accrual through preview and confirm (the paired path when the next month is open, otherwise pending). */
async function accrue(company, request) {
  const path = `/api/v1/companies/${company}/accruals`;
  const preview = await send("POST", `${path}/preview`, request);
  const created = await send("POST", path, { ...request, commandKey: randomUUID(), fingerprint: fingerprintOf(preview, "accrual") });
  return created.accrualId;
}

async function main() {
  const ids = JSON.parse(await readFile(seedIdsFile, "utf8"));
  const accrualCompanies = {};
  const accrualIds = {};
  for (const lang of ["ZH", "EN"]) {
    const key = lang.toLowerCase();
    const codes = { paired: `ACP${lang}`, yearEnd: `ACY${lang}`, closeBlock: `ACB${lang}`, ai: `ACA${lang}` };
    accrualCompanies[key] = codes;
    for (const [what, closeMode] of [["paired", "annual"], ["yearEnd", "annual"], ["ai", "annual"], ["closeBlock", "monthly-teaching"]]) {
      const code = codes[what];
      await createCompany(code, `虚构 FG32-B ${what}`, closeMode);
      await voucher(code, "2026-01-05", 10_000, "FG32-B opening sale", "1000", "6111");
      console.log("seeded accrual company", code);
    }
    // 年结：年度模式下十二月结账要求 01–11 月已冻结（仍为开放的前期会成为结账阻塞项，Gate 2 第 4 次运行 91d 暴露）。
    for (let month = 1; month <= 11; month++) await setPeriod(codes.yearEnd, `2026-${String(month).padStart(2, "0")}`, "frozen");
    // 关账被拦住：2026-04 的应计在 2026-05 冻结时成为待冲回（§5 用例 5 / 5c）。
    const block = codes.closeBlock;
    for (const month of ["2026-01", "2026-02", "2026-03", "2026-04", "2026-05"]) await setPeriod(block, month, "open");
    await setPeriod(block, "2026-05", "frozen");
    const pending = await accrue(block, { ...EXPENSE, name: "4月电费 / April electricity", period: "2026-04" });
    // ✦ 入口：一笔成对应计（得到应计凭证 id）与一个摊销计划（预付费用，来源凭证已过账）。
    const ai = codes.ai;
    const accrualId = await accrue(ai, EXPENSE);
    const detail = await send("GET", `/api/v1/companies/${ai}/accruals/${accrualId}`);
    const source = await voucher(ai, "2026-01-02", 1_200_000, "FG32-A prepaid insurance", "1123", "1000");
    const schedule = { kind: "prepaid", method: "monthly", name: "年度保险 / Annual insurance", totalMinor: 1_200_000, startDate: "2026-01-01", endDate: "2026-12-31", balanceAccount: "1123", plAccount: "6602", sourceJournalId: source };
    const schedules = `/api/v1/companies/${ai}/deferral-schedules`;
    const preview = await send("POST", `${schedules}/preview`, schedule);
    const created = await send("POST", schedules, { ...schedule, commandKey: randomUUID(), fingerprint: fingerprintOf(preview, "schedule") });
    accrualIds[key] = { pending, accrual: accrualId, accrualEntry: detail.accrualEntryId, schedule: created.scheduleId };
  }
  await writeFile(seedIdsFile, `${JSON.stringify({ ...ids, accrualCompanies, accrualIds }, null, 2)}\n`);
}
await main();
