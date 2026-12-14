// FG32-A (D1197) "夹具时间与 ID": companies A and B on a fixed clock, periods 2026-01 … 2026-04 and
// 2027-01 … 2027-02 (the months between are not created yet, so they are "not due"), the four
// schedule accounts and two source journals per company. Ids come from `nextId` only.
import Database from "better-sqlite3";
import { JournalService, MasterDataService } from "@erp/core/application";
import type { AccountInput } from "@erp/core/domain";
import { journalTools } from "../../src/storage/journals.ts";
import { createMasterDataStore } from "../../src/storage/master-data.ts";
import { createSqliteStorage } from "../../src/storage/index.ts";

export const deferralCompanies = ["A", "B"] as const;
export const deferralAccounts = {
  prepaid: "1230",
  expense: "6602",
  deferredRevenue: "2205",
  revenue: "4100",
  cash: "1000",
} as const;
export const deferralPeriods = ["2026-01", "2026-02", "2026-03", "2026-04", "2027-01", "2027-02"];
export interface SourceLine {
  readonly account: string;
  readonly debit?: string;
  readonly credit?: string;
}
/** Dr `debit` / Cr `credit`, `amount` ("x.xx") each. */
export const twoLines = (debit: string, credit: string, amount: string): SourceLine[] => [
  { account: debit, debit: amount },
  { account: credit, credit: amount },
];
/** Source O: Dr prepaid 1,200.00 / Cr cash. Source S: Dr cash 2,400.00 / Cr deferred revenue. */
export const deferralSources = {
  prepaid: twoLines(deferralAccounts.prepaid, deferralAccounts.cash, "1200.00"),
  deferred: twoLines(deferralAccounts.cash, deferralAccounts.deferredRevenue, "2400.00"),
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
const scheduleAccounts: readonly AccountInput[] = [
  account(deferralAccounts.prepaid, "预付保险费 / Prepaid insurance", "ASSET", "prepayments"),
  account(deferralAccounts.expense, "保险费 / Insurance expense", "EXPENSE", "operatingExpense"),
  account(
    deferralAccounts.deferredRevenue,
    "预收订阅款 / Deferred subscription revenue",
    "LIABILITY",
    "otherLiabilities",
  ),
  account(deferralAccounts.revenue, "订阅收入 / Subscription revenue", "REVENUE", "sales"),
];

export const SOURCE_DATE = "2026-01-05";
export interface DeferralSeedOptions {
  /** The fixed day (YYYY-MM-DD) every seeded row records. */
  readonly today: string;
  readonly nextId: () => string;
}
export type DeferralSourceIds = Record<
  (typeof deferralCompanies)[number],
  Record<keyof typeof deferralSources, string>
>;

/** Keeps only the §"夹具" periods: drops 2026-05 … 2026-12 and opens 2027-01 … 2027-02. */
function shapePeriods(filename: string) {
  const db = new Database(filename);
  try {
    db.prepare("DELETE FROM periods WHERE month BETWEEN '2026-05' AND '2026-12'").run();
    const open = db.prepare(
      "INSERT INTO periods(company_id,month,status,revision,modules) VALUES(?,?,'open',1,'[]')",
    );
    for (const company of deferralCompanies)
      for (const month of ["2027-01", "2027-02"]) open.run(company, month);
    db.pragma("wal_checkpoint(TRUNCATE)");
  } finally {
    db.close();
  }
}

/** Posts one manual journal of `lines` on `date` and returns its journal id. */
export async function postSourceJournal(
  journals: JournalService,
  company: string,
  ids: () => string,
  date: string,
  lines: readonly SourceLine[],
) {
  const draft = {
    id: ids(),
    revision: 0,
    sourceRef: `FG32A-SOURCE-${ids()}`,
    date,
    memo: "FG32-A deferral source",
    kind: "normal" as const,
    operation: "journal" as const,
    originalId: null,
    headerDimensions: {},
    lines: lines.map(({ account: code, debit = "", credit = "" }) => ({
      account: code,
      debit,
      credit,
      dimensions: {},
      suspense: null,
    })),
  };
  const saved = await journals.save(company, draft as never);
  const shown = await journals.preview(company, saved);
  const receipt = await journals.confirm({
    company,
    draftId: saved.id,
    revision: saved.revision,
    fingerprint: shown.fingerprint,
    idempotencyKey: ids(),
    confirmation: "POST",
  });
  const [journalId] = receipt.journalIds;
  if (journalId === undefined) throw new Error("The source journal was not posted");
  return journalId;
}

/** Migrates `filename` and seeds both companies; returns each company's source journal ids. */
export async function seedDeferralSchedules(
  filename: string,
  { today, nextId }: DeferralSeedOptions,
): Promise<DeferralSourceIds> {
  const storage = createSqliteStorage({ filename });
  try {
    await storage.migrate();
  } finally {
    await storage.close();
  }
  const now = () => `${today}T00:00:00.000Z`;
  const store = createMasterDataStore({ filename });
  const master = new MasterDataService(store, now);
  const journals = new JournalService(store, { ...journalTools, id: nextId, now });
  const sources = {} as DeferralSourceIds;
  try {
    for (const company of deferralCompanies) {
      await master.createCompany({
        code: company,
        name: `Company ${company}`,
        currency: "CNY",
        scale: 2,
        year: 2026,
        closeMode: "annual",
      });
      for (const input of scheduleAccounts) await master.saveAccount(company, input, 0);
      const post = (source: keyof typeof deferralSources) =>
        postSourceJournal(journals, company, nextId, SOURCE_DATE, deferralSources[source]);
      sources[company] = { prepaid: await post("prepaid"), deferred: await post("deferred") };
    }
  } finally {
    await store.close();
  }
  shapePeriods(filename);
  return sources;
}
