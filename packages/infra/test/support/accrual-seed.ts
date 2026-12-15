// FG32-B (D1208) "夹具": company A (annual close, twelve open periods) on a fixed clock with the
// accrual accounts and one cash sale; fixtures force a month's status or fill the turnover capacity.
import Database from "better-sqlite3";
import { JournalService, MasterDataService, type MasterDataStore } from "@erp/core/application";
import type { AccountInput } from "@erp/core/domain";
import { journalTools } from "../../src/storage/journals.ts";
import { createMasterDataStore } from "../../src/storage/master-data.ts";
import { createSqliteStorage } from "../../src/storage/index.ts";
import { postSourceJournal, twoLines } from "./deferral-schedule-seed.ts";
import { idCounter } from "./deferral-schedule-http.ts";
import { fixedId, type InventoryTestLedger } from "./inventory-ledger.ts";

export const ACCRUAL_TODAY = "2026-01-05";
export const accrualAccounts = {
  electricity: "6610",
  accruedExpenses: "2241",
  interestReceivable: "1132",
  interestIncome: "6111",
  cash: "1000",
  accountsPayable: "2202",
} as const;

const account = (
  code: string,
  name: string,
  category: AccountInput["category"],
  reportGroup: AccountInput["reportGroup"],
): AccountInput => ({
  code,
  name,
  category,
  reportGroup,
  normalSide: category === "ASSET" || category === "EXPENSE" ? "DEBIT" : "CREDIT",
  purpose: "general",
  controlModule: null,
  contraOf: null,
  manualAllowed: true,
  active: true,
});
const seededAccounts: readonly AccountInput[] = [
  account(accrualAccounts.electricity, "电费 / Electricity", "EXPENSE", "operatingExpense"),
  account(
    accrualAccounts.accruedExpenses,
    "应付费用 / Accrued expenses",
    "LIABILITY",
    "otherLiabilities",
  ),
  account(
    accrualAccounts.interestReceivable,
    "应收利息 / Interest receivable",
    "ASSET",
    "otherAssets",
  ),
  account(accrualAccounts.interestIncome, "利息收入 / Interest income", "REVENUE", "otherRevenue"),
  account(accrualAccounts.accountsPayable, "应付账款 / Accounts payable", "LIABILITY", "payables"),
];

/**
 * Creates company `company` (twelve open months of `year`) with the accrual accounts and one cash
 * sale on `year`-01-05, so it has turnover; its journal ids come from `nextId` only.
 */
export async function addAccrualCompany(
  store: MasterDataStore,
  company: string,
  year: number,
  nextId: () => string,
) {
  const now = () => `${ACCRUAL_TODAY}T00:00:00.000Z`;
  const master = new MasterDataService(store, now);
  const journals = new JournalService(store, { ...journalTools, id: nextId, now });
  await master.createCompany({
    code: company,
    name: `Company ${company}`,
    currency: "CNY",
    scale: 2,
    year,
    closeMode: "annual",
  });
  for (const input of seededAccounts) await master.saveAccount(company, input, 0);
  const sale = twoLines(accrualAccounts.cash, accrualAccounts.interestIncome, "100.00");
  await postSourceJournal(journals, company, nextId, `${year}-01-05`, sale);
}

/** Migrates `filename` and adds company `company` for `year` (see `addAccrualCompany`). */
export async function seedAccruals(filename: string, company = "A", year = 2026) {
  const storage = createSqliteStorage({ filename });
  try {
    await storage.migrate();
  } finally {
    await storage.close();
  }
  const store = createMasterDataStore({ filename });
  try {
    await addAccrualCompany(store, company, year, idCounter(1));
  } finally {
    await store.close();
  }
  withWritable(filename, (db) => db.pragma("wal_checkpoint(TRUNCATE)"));
}

function withWritable<T>(filename: string, work: (db: Database.Database) => T): T {
  const db = new Database(filename);
  try {
    return work(db);
  } finally {
    db.close();
  }
}

/** Forces `month`'s status outside the API (the cases whose fixture is a frozen or closed month). */
export const forcePeriodStatus = (
  filename: string,
  month: string,
  status: "open" | "frozen" | "closed",
  company = "A",
) =>
  withWritable(filename, (db) =>
    db
      .prepare("UPDATE periods SET status=? WHERE company_id=? AND month=?")
      .run(status, company, month),
  );
/** Removes `month` (a month not created yet). */
export const dropPeriod = (filename: string, month: string, company = "A") =>
  withWritable(filename, (db) =>
    db.prepare("DELETE FROM periods WHERE company_id=? AND month=?").run(company, month),
  );
const minorText = (minor: number) =>
  `${BigInt(minor) / 100n}.${String(BigInt(minor) % 100n).padStart(2, "0")}`;
/**
 * §5 用例 8b–8f: posts one manual journal (Dr cash / Cr accounts payable on `date`, so the P&L and
 * any closing journal stay as they were) leaving only `headroomMinor` of turnover capacity
 * (Number.MAX_SAFE_INTEGER); returns T after it.
 */
export async function fillTurnover(
  env: InventoryTestLedger,
  headroomMinor: number,
  date = "2026-01-10",
  company = "A",
) {
  const before = await env.store.read((repo) => repo.journalTurnover(company));
  const pad = Number.MAX_SAFE_INTEGER - before - headroomMinor;
  const lines = twoLines(accrualAccounts.cash, accrualAccounts.accountsPayable, minorText(pad));
  await postSourceJournal(env.ledger.journals, company, manualIds, date, lines);
  return before + pad;
}
let nextManualId = 7000;
const manualIds = () => fixedId(nextManualId++);
