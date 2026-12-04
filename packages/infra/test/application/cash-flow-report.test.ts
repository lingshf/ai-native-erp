// FAMA-04 (D843, D854): the cash flow statement over real SQLite: vouchers are read per stage,
// watermark, month and company, the account override decides the class, and a mixed voucher is
// listed rather than guessed.
import { randomUUID } from "node:crypto";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, expect, it } from "vitest";
import {
  JournalService,
  MasterDataService,
  PeriodCloseService,
  ReportService,
} from "@erp/core/application";
import type { AccountInput, JournalDraft, TrialStage } from "@erp/core/domain";
import { reportSchema } from "@erp/core/contracts";
import { createSqliteStorage } from "../../src/storage/index.ts";
import { createMasterDataStore } from "../../src/storage/master-data.ts";
import { journalTools } from "../../src/storage/journals.ts";

let directory: string,
  store: ReturnType<typeof createMasterDataStore>,
  master: MasterDataService,
  journals: JournalService,
  reports: ReportService;
const general = {
  purpose: "general",
  controlModule: null,
  contraOf: null,
  manualAllowed: true,
  active: true,
} as const;
type AccountFields = Pick<AccountInput, "category" | "reportGroup" | "cashFlowClass">;
const account = (code: string, name: string, side: "DEBIT" | "CREDIT", fields: AccountFields) =>
  ({ ...general, code, name, normalSide: side, ...fields }) satisfies AccountInput;
const added: AccountInput[] = [
  account("1002", "Bank", "DEBIT", { category: "ASSET", reportGroup: "cash" }),
  account("1600", "Equipment", "DEBIT", { category: "ASSET", reportGroup: "fixedAssets" }),
  account("2100", "Short-term loan", "CREDIT", {
    ...{ category: "LIABILITY", reportGroup: "otherLiabilities" },
    cashFlowClass: "financing",
  }),
];
beforeEach(async () => {
  directory = await mkdtemp(join(tmpdir(), "erp-cash-flow-"));
  const filename = join(directory, "fixture.sqlite");
  const storage = createSqliteStorage({ filename });
  try {
    await storage.migrate();
  } finally {
    await storage.close();
  }
  store = createMasterDataStore({ filename });
  master = new MasterDataService(store);
  journals = new JournalService(store, journalTools);
  reports = new ReportService(store);
  for (const code of ["A", "B"]) {
    await master.createCompany({
      code,
      name: code,
      currency: "CNY",
      scale: 2,
      year: 2026,
      closeMode: "annual",
    });
    for (const account of added) await master.saveAccount(code, account, 0);
  }
});
afterEach(async () => {
  await store?.close();
  if (directory) await rm(directory, { recursive: true, force: true });
});

type Line = [account: string, debit: string, credit: string];
async function post(
  company: string,
  date: string,
  lines: Line[],
  kind: JournalDraft["kind"] = "normal",
) {
  const draft: JournalDraft = {
    id: randomUUID(),
    revision: 0,
    sourceRef: randomUUID(),
    date,
    memo: "Cash flow",
    kind,
    operation: "journal",
    originalId: null,
    headerDimensions: {},
    lines: lines.map(([account, debit, credit]) => ({
      account,
      debit,
      credit,
      dimensions: {},
      suspense: null,
    })),
  };
  const saved = await journals.save(company, draft);
  const preview = await journals.preview(company, saved);
  await journals.confirm({
    company,
    draftId: saved.id,
    revision: saved.revision,
    fingerprint: preview.fingerprint,
    idempotencyKey: randomUUID(),
    confirmation: "POST",
  });
  return saved;
}
type Snapshot = { watermark: number; accountRevision: number };
async function cashFlow(stage: TrialStage, snapshot?: Snapshot, month = "2026-01") {
  const report = reportSchema.parse(await reports.report("A", month, stage, snapshot));
  const classes = Object.fromEntries(
    report.cashFlow.classes.map(({ cashFlowClass, inflow, outflow }) => [
      cashFlowClass,
      [inflow, outflow],
    ]),
  );
  const check = report.reconciliation.checks.find((item) => item.id === "cashFlow");
  return { ...report.cashFlow, classes, check };
}

it("reads per voucher from SQLite, honours the override and lists a mixed voucher", async () => {
  await post("A", "2026-01-02", [
    ["1002", "100.00", ""],
    ["1200", "", "60.00"],
    ["4000", "", "40.00"],
  ]);
  await post("A", "2026-01-03", [
    ["1600", "100.00", ""],
    ["5000", "20.00", ""],
    ["1002", "", "120.00"],
  ]);
  await post("A", "2026-01-04", [
    ["1002", "50.00", ""],
    ["2100", "", "50.00"],
  ]);
  // Same bank account on both sides of a single-class voucher: summed per account, cash net 70.
  await post("A", "2026-01-05", [
    ["1000", "100.00", ""],
    ["1200", "", "100.00"],
    ["5000", "30.00", ""],
    ["1000", "", "30.00"],
  ]);
  await post("A", "2026-01-06", [
    ["1002", "10.00", ""],
    ["1000", "", "10.00"],
  ]);
  const mixed = await post("A", "2026-01-07", [
    ["1002", "100.00", ""],
    ["1200", "", "100.00"],
    ["1600", "100.00", ""],
    ["1002", "", "100.00"],
  ]);
  await post("A", "2026-02-01", [
    ["1000", "9.00", ""],
    ["4000", "", "9.00"],
  ]);
  await post("B", "2026-01-02", [
    ["1000", "7.00", ""],
    ["4000", "", "7.00"],
  ]);
  const { watermark, accountRevision } = reportSchema.parse(
    await reports.report("A", "2026-01", "adjusted"),
  );
  await post(
    "A",
    "2026-01-31",
    [
      ["5000", "3.00", ""],
      ["1000", "", "3.00"],
    ],
    "adjusting",
  );

  const unadjusted = await cashFlow("unadjusted");
  expect(unadjusted.classes).toEqual({
    operating: [10000 + 7000, 2000],
    investing: [0, 10000],
    financing: [5000, 0],
  });
  expect(unadjusted).toMatchObject({ opening: 0, closing: 10000, change: 10000 });
  expect(unadjusted.unclassified).toEqual({
    count: 1,
    cashNet: 0,
    items: [{ entryId: mixed.id, sourceRef: mixed.sourceRef, date: "2026-01-07", cashNet: 0 }],
  });
  expect(unadjusted.check).toMatchObject({ left: 10000, right: 10000, pass: false });

  for (const stage of ["adjusted", "postClosing"] as const)
    expect((await cashFlow(stage)).classes.operating).toEqual([17000, 2300]);
  expect((await cashFlow("adjusted", { watermark, accountRevision })).classes.operating).toEqual([
    17000, 2000,
  ]);
  // February opens with January's closing cash and ties on its own vouchers only.
  const february = await cashFlow("adjusted", undefined, "2026-02");
  expect(february).toMatchObject({ opening: 9700, closing: 10600, change: 900 });
  expect(february.classes).toEqual({ operating: [900, 0], investing: [0, 0], financing: [0, 0] });
  expect(february.check?.pass).toBe(true);
});

it("round-trips the override through the account store and refuses one on a cash account", async () => {
  expect(await master.account("A", "2100")).toMatchObject({ cashFlowClass: "financing" });
  const loan = await master.account("A", "2100");
  const { cashFlowClass: _, ...cleared } = loan;
  await master.saveAccount("A", { ...cleared, cashFlowClass: null }, loan.revision);
  expect(await master.account("A", "2100")).not.toHaveProperty("cashFlowClass");
  expect(await master.account("A", "1600")).not.toHaveProperty("cashFlowClass");
  const bank = await master.account("A", "1002");
  await expect(async () =>
    master.saveAccount("A", { ...bank, cashFlowClass: "operating" }, bank.revision),
  ).rejects.toMatchObject({ code: "INVALID_INPUT" });
  await post("A", "2026-01-04", [
    ["1002", "50.00", ""],
    ["2100", "", "50.00"],
  ]);
  expect((await cashFlow("adjusted")).classes).toMatchObject({
    operating: [5000, 0],
    financing: [0, 0],
  });
});

// FAMA-11 (D902) AC3: a closed month reconciles on the pre-closing (adjusted) basis, and the
// indirect method adds no reconciliation check.
it("reads a closed month's indirect method on the adjusted basis and leaves the checks as they were", async () => {
  const monthly = { code: "M", name: "M", currency: "CNY", scale: 2, year: 2026 } as const;
  await master.createCompany({ ...monthly, closeMode: "monthly-teaching" });
  const pair = (debit: string, credit: string, amount: string): Line[] => [
    [debit, amount, ""],
    [credit, "", amount],
  ];
  await post("M", "2026-01-02", pair("1000", "4000", "100.00"));
  await post("M", "2026-01-03", pair("5000", "1200", "30.00"));
  await post("M", "2026-01-31", pair("5000", "1200", "5.00"), "adjusting");
  const closing = new PeriodCloseService(store, journalTools);
  const command = { company: "M", month: "2026-01", revision: 1, commandId: randomUUID() };
  const preview = await closing.preview(command);
  expect(preview).toMatchObject({ action: "close", netProfit: 6500, blockers: [] });
  await closing.confirm({ ...command, fingerprint: preview.fingerprint, confirmation: "CLOSE" });
  const read = async (stage: TrialStage) =>
    reportSchema.parse(await reports.report("M", "2026-01", stage));
  const [adjusted, closed] = [await read("adjusted"), await read("postClosing")];
  expect(adjusted.cashFlow.indirect).toMatchObject({ basisStage: "adjusted", difference: 0 });
  expect(closed.cashFlow.indirect).toEqual(adjusted.cashFlow.indirect);
  expect(closed.reconciliation.checks.map(({ id, pass }) => [id, pass])).toEqual(
    ["trial", "balanceSheet", "equitySummary", "profit", "cashFlow"].map((id) => [id, true]),
  );
  expect(closed.reconciliation.allPass).toBe(true);
});
