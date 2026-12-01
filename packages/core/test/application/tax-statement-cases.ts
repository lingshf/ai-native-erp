// TAX-06 acceptance 1–4: the statement scenarios, shared by the test and the base recording in
// `fixtures/tax-06-base.json`. Their setups fix the ids and rows, so they must not change.
import { taxPeriodEnd } from "../../src/application/tax-settlement-journal.ts";
import { withRawDatabase } from "../../../infra/test/support/tax-ledger.ts";
import {
  company,
  otherSettlementAccount,
  settlementAccount,
  type TaxSettlementApp,
} from "../../../infra/test/support/tax-settlement-app.ts";

export interface StatementCase {
  readonly name: string;
  readonly setup: (app: TaxSettlementApp) => Promise<unknown>;
  readonly taxPeriod: string;
}
export interface OutcomeCase extends StatementCase {
  readonly expected: { readonly creditOffsetMinor: number; readonly payableAfterMinor: number };
}

export const statementRequest = (taxPeriod: string) => ({
  company,
  taxPeriod,
  accountingDate: taxPeriodEnd(taxPeriod),
});

async function settle(app: TaxSettlementApp, taxPeriod: string, sale: number, purchase: number) {
  if (sale) await app.sale(`${taxPeriod}-05`, sale);
  if (purchase) await app.purchase(`${taxPeriod}-06`, purchase);
  return app.settle(taxPeriod, taxPeriodEnd(taxPeriod));
}
/** July settled at 400 payable (§4 example). */
const july = (app: TaxSettlementApp) => settle(app, "2026-07", 1200, 800);

export const outcomeCases: readonly OutcomeCase[] = [
  {
    name: "§4 September uses August's 600 credit and owes 300",
    async setup(app) {
      await july(app);
      await app.pay("2026-08-10", 400);
      await settle(app, "2026-08", 300, 900);
      await app.sale("2026-09-05", 1000);
      await app.purchase("2026-09-06", 100);
    },
    taxPeriod: "2026-09",
    expected: { creditOffsetMinor: 600, payableAfterMinor: 300 },
  },
  {
    name: "§4 August correction of 50 adds to the 300 payable",
    async setup(app) {
      await july(app);
      await app.pay("2026-08-10", 400);
      await settle(app, "2026-08", 300, 900);
      await settle(app, "2026-09", 1000, 100);
      await app.purchase("2026-08-20", -50);
    },
    taxPeriod: "2026-08",
    expected: { creditOffsetMinor: 0, payableAfterMinor: 350 },
  },
  ...[200, 400, 600].map(
    (credit): OutcomeCase => ({
      name: `R9 ② −${credit} against 400 payable`,
      setup: async (app) => {
        await july(app);
        await app.purchase("2026-08-06", credit);
      },
      taxPeriod: "2026-08",
      expected: { creditOffsetMinor: 0, payableAfterMinor: Math.max(400 - credit, 0) },
    }),
  ),
  {
    name: "R9 ① 2026-10 uses the earlier-created batch first",
    async setup(app) {
      await settle(app, "2026-09", 0, 100);
      await settle(app, "2026-08", 0, 100);
      await app.sale("2026-10-05", 150);
    },
    taxPeriod: "2026-10",
    expected: { creditOffsetMinor: 150, payableAfterMinor: 0 },
  },
  {
    name: "a zero statement keeps the payable",
    async setup(app) {
      await july(app);
      await app.sale("2026-08-05", 300);
      await app.sale("2026-08-06", -300);
    },
    taxPeriod: "2026-08",
    expected: { creditOffsetMinor: 0, payableAfterMinor: 400 },
  },
  {
    name: "unchanged keeps the payable",
    setup: july,
    taxPeriod: "2026-07",
    expected: { creditOffsetMinor: 0, payableAfterMinor: 400 },
  },
  {
    name: "after a settings change only events past the boundary count (TAX-AC-22)",
    async setup(app) {
      await july(app);
      await app.pay("2026-08-10", 400);
      await app.addOtherSettlementAccount();
      await app.configure(otherSettlementAccount);
      await app.sale("2026-08-05", 500);
    },
    taxPeriod: "2026-08",
    expected: { creditOffsetMinor: 0, payableAfterMinor: 500 },
  },
];

/**
 * A payable at the safe integer limit, written raw as journals cannot reach it, then a statement
 * of 1: the preview reports the payable after it as overflow, while the confirm still records it.
 */
export const safeLimitCase: StatementCase = {
  name: "a statement past a payable at the safe integer limit",
  async setup(app) {
    await app.sale("2026-07-05", 1);
    withRawDatabase(app.filename, (db) =>
      db
        .prepare(
          "INSERT INTO tax_position_events(company_id,sequence,event_id,kind,cancels,tax_period,accounting_date,amount_minor,settlement_account,journal_id,settings_revision,recorded_at) SELECT ?,1,'TS-000001','statement',NULL,'2026-06','2026-06-30',?,?,id,1,'2026-10-01T00:00:00.000Z' FROM journal_entries ORDER BY sequence LIMIT 1",
        )
        .run(company, Number.MAX_SAFE_INTEGER, settlementAccount),
    );
  },
  taxPeriod: "2026-07",
};
