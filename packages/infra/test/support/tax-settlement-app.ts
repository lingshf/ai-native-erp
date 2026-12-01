// TAX-03 test support: the tax settlement service on a seeded SQLite ledger, with an injected
// clock from 2026-10-01T00:00:00.000Z and sequential UUIDs, plus TRADE tax detail helpers.
import { copyFile, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, afterEach, beforeAll, beforeEach, expect } from "vitest";
import {
  type JournalTools,
  JournalService,
  PeriodCloseService,
  TaxSettlementService,
  TradeMasterService,
} from "@erp/core/application";
import { journalTools } from "../../src/storage/journals.ts";
import {
  company,
  type NetLine,
  paymentAccount,
  seedTaxTemplate,
  settlementAccount,
  taxLedger,
  withRawDatabase,
} from "./tax-ledger.ts";
import { configs } from "./trade-ledger.ts";

export { company, paymentAccount, seedTaxTemplate, settlementAccount } from "./tax-ledger.ts";
export const [inputTax, outputTax, receivables, payables] = ["1400", "2200", "1300", "2100"];
/** A second tax settlement account for settings changes. */
export const otherSettlementAccount = "2180";

const taxLiability = (code: string, name: string) => ({
  code,
  name,
  category: "LIABILITY" as const,
  reportGroup: "taxLiabilities" as const,
  controlModule: "TAX" as const,
  purpose: "control" as const,
  normalSide: "CREDIT" as const,
  contraOf: null,
  active: true,
  manualAllowed: false,
});

/** Fixed tools: UUIDv4-shaped ids counting up, a clock ticking one second per call. */
export function fixtureTools(): JournalTools {
  let ids = 0;
  let ticks = 0;
  const start = Date.parse("2026-10-01T00:00:00.000Z");
  return {
    hash: journalTools.hash,
    id: () => `00000000-0000-4000-8000-${(++ids).toString(16).padStart(12, "0")}`,
    now: () => new Date(start + 1000 * ticks++).toISOString(),
  };
}

const evidenceTables = [
  "tax_settlement_settings",
  "tax_position_events",
  "tax_statement_lines",
  "tax_statement_details",
  "tax_detail_claims",
  "journal_entries",
  "receipts",
];

/** The service under test and the steps the acceptance scenarios are written in. */
export function taxSettlementApp(filename: string) {
  const ledger = taxLedger(filename);
  const tools = fixtureTools();
  const tax = new TaxSettlementService(
    ledger.store,
    new JournalService(ledger.store, tools),
    tools,
  );
  const closing = new PeriodCloseService(ledger.store, tools);
  const trade = (date: string, lines: readonly NetLine[]) =>
    ledger.postJournal("TRADE", date, lines);

  async function settle(taxPeriod: string, accountingDate: string) {
    const request = { company, taxPeriod, accountingDate };
    const preview = await tax.previewStatement(request);
    const { fingerprint } = preview;
    const result = await tax.confirmStatement({
      ...request,
      fingerprint,
      idempotencyKey: tools.id(),
    });
    return { preview, result };
  }
  async function pay(accountingDate: string, amountMinor: number) {
    const request = { company, accountingDate, amountMinor };
    const { fingerprint } = await tax.previewPayment(request);
    return tax.confirmPayment({ ...request, fingerprint, idempotencyKey: tools.id() });
  }
  async function cancel(eventId: string, accountingDate: string) {
    const request = { company, eventId, accountingDate };
    const { fingerprint } = await tax.previewCancel(request);
    return tax.confirmCancel({ ...request, fingerprint, idempotencyKey: tools.id() });
  }
  /** Closes every month of 2026 up to and including `month`. */
  async function closeThrough(month: string) {
    const periods = await ledger.master.periods(company, { limit: 12 });
    for (const period of periods.items.filter((item) => item.month <= month)) {
      const command = {
        company,
        month: period.month,
        revision: period.revision,
        commandId: tools.id(),
      };
      const { fingerprint } = await closing.preview(command);
      await closing.confirm({ ...command, fingerprint, confirmation: "CLOSE" });
    }
  }
  const rowCounts = () =>
    withRawDatabase(filename, (db) =>
      evidenceTables.map((table) => db.prepare(`SELECT count(*) FROM ${table}`).pluck().get()),
    );
  const journalLines = (entryId: string) =>
    withRawDatabase(filename, (db) =>
      db
        .prepare(
          "SELECT account_code AS account, debit_minor AS debit, credit_minor AS credit FROM journal_lines WHERE entry_id=? ORDER BY line_no",
        )
        .all(entryId),
    );
  const journalDates = (entryId: string) =>
    withRawDatabase(filename, (db) =>
      db
        .prepare(
          "SELECT accounting_date AS date, tax_date AS taxDate FROM journal_entries WHERE id=?",
        )
        .get(entryId),
    );
  /** §6: every account and the position reconcile. */
  async function expectBalanced() {
    const reconciliation = await tax.reconciliation(company);
    expect(reconciliation.accounts.filter((line) => line.differenceMinor !== 0)).toEqual([]);
    expect(reconciliation).toMatchObject({ positionDifferenceMinor: 0, balanced: true });
    return reconciliation;
  }

  return {
    ...ledger,
    filename,
    tools,
    tax,
    configure: (settlement = settlementAccount) =>
      tax.saveSettings({ company, settlementAccount: settlement, paymentAccount }),
    /** Output tax of a sale (negative for a credit note). */
    sale: (date: string, outputMinor: number) =>
      trade(date, [
        [receivables, outputMinor],
        [outputTax, -outputMinor],
      ]),
    /** Input tax of a purchase (negative for a returned purchase). */
    purchase: (date: string, inputMinor: number) =>
      trade(date, [
        [inputTax, inputMinor],
        [payables, -inputMinor],
      ]),
    settle,
    pay,
    cancel,
    closeThrough,
    rowCounts,
    journalLines,
    journalDates,
    expectBalanced,
    /** Points the VAT output account at `account` in a new tax code revision. */
    retargetVatOutput: (account: string) => {
      const vat = configs.find((command) => command.kind === "taxCode" && command.code === "VAT");
      if (vat?.kind !== "taxCode") throw new Error("VAT fixture missing");
      const data = { ...vat.data, outputAccount: account };
      return new TradeMasterService(ledger.store).save({ ...vat, expectedRevision: 1, data });
    },
    /** Adds the second settlement account, a TAX control liability like the first. */
    addOtherSettlementAccount: () =>
      ledger.master.saveAccount(
        company,
        taxLiability(otherSettlementAccount, "Tax settlement B"),
        0,
      ),
  };
}
export type TaxSettlementApp = ReturnType<typeof taxSettlementApp>;

/** Registers the hooks that give each test its own copy of the seeded ledger; returns its app. */
export function useTaxSettlementApp(): () => TaxSettlementApp {
  let templateDirectory = "";
  let directory = "";
  let template = "";
  let app: TaxSettlementApp | undefined;
  beforeAll(async () => {
    templateDirectory = await mkdtemp(join(tmpdir(), "erp-tax03-template-"));
    template = join(templateDirectory, "template.sqlite");
    await seedTaxTemplate(template);
  });
  afterAll(() => rm(templateDirectory, { recursive: true, force: true }));
  beforeEach(async () => {
    directory = await mkdtemp(join(tmpdir(), "erp-tax03-"));
    const filename = join(directory, "ledger.sqlite");
    await copyFile(template, filename);
    app = taxSettlementApp(filename);
  });
  afterEach(async () => {
    await app?.close();
    await rm(directory, { recursive: true, force: true });
  });
  return () => {
    if (!app) throw new Error("No tax settlement app outside a test");
    return app;
  };
}

/**
 * The ledger accounts 2400–2899: 500 copies of the output tax account, for a statement above 500
 * lines. Copied in one raw transaction, as 500 audited account saves take longer than a test.
 */
export function addManyTaxAccounts(filename: string): string[] {
  const codes = Array.from({ length: 500 }, (_, index) => String(2400 + index));
  withRawDatabase(filename, (db) => {
    db.exec(`CREATE TEMP TABLE copied AS SELECT * FROM accounts WHERE code='${outputTax}'`);
    const rename = db.prepare("UPDATE copied SET code=?");
    const insert = db.prepare("INSERT INTO accounts SELECT * FROM copied");
    db.transaction(() => {
      for (const code of codes) {
        rename.run(code);
        insert.run();
      }
    })();
  });
  return codes;
}
