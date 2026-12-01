// FX-04 acceptance 3 (FX-AC-5, fx design §13.3): every database constraint of the seven side
// tables rejects its violation, a valid row of each inserts, and no row ever changes.
import { randomUUID } from "node:crypto";
import type Database from "better-sqlite3";
import { describe, expect, it } from "vitest";
import * as write from "../src/storage/fx-amounts.ts";
import {
  addAction,
  addForeignDocument,
  addForeignItem,
  addSettlement,
  rawConnection,
  usdRate,
  withRaw,
} from "./support/fx-amounts-fixture.ts";
import { foreignLedgers } from "./support/fx-amounts-ledger.ts";

const company = "DEFAULT";
const foreignLedger = foreignLedgers("storage");
/** Valid rows of every side table over freshly cloned foreign parents. */
function validRows(db: Database.Database) {
  const document = addForeignDocument(db);
  const item = addForeignItem(db);
  const settlementId = addSettlement(db, item, "2026-08-10", 500);
  const actionId = addAction(db, item, "2026-08-20");
  const line = db
    .prepare("SELECT entry_id,line_no,account_code FROM journal_lines LIMIT 1")
    .get() as { entry_id: string; line_no: number; account_code: string };
  const money = { netAccMinor: 7000, taxAccMinor: 0, grossAccMinor: 7000 };
  return {
    document: { documentId: document.documentId, ...usdRate, ...money },
    line: {
      documentId: document.documentId,
      lineId: document.lineId,
      netAccMinor: 7000,
      deductibleTaxAccMinor: 0,
      expenseTaxAccMinor: 0,
      grossAccMinor: 7000,
    },
    item: { itemId: item, ...usdRate, ...money },
    settlement: {
      settlementId,
      itemId: item,
      ...usdRate,
      histAccMinor: 3500,
      unrealizedAccMinor: 0,
      paidAccMinor: 3500,
      discountAccMinor: 0,
      realizedAccMinor: 0,
    },
    action: {
      actionId,
      itemId: item,
      histAccMinor: 100,
      unrealizedAccMinor: 0,
      realizedAccMinor: 0,
    },
    unrealized: {
      itemId: item,
      sourceKind: "revaluation" as const,
      sourceId: randomUUID(),
      plAccount: "5000",
      dimensionKey: "{}",
      effectiveDate: "2026-07-31",
      amountAccMinor: 200,
    },
    currency: {
      entryId: line.entry_id,
      lineNo: line.line_no,
      account: line.account_code,
      currency: "USD",
      debitTxnMinor: 100,
      creditTxnMinor: 0,
      rateE8: usdRate.rateE8,
      factor: 1,
    },
  };
}

type Kind = keyof ReturnType<typeof validRows>;
const inserts: Record<
  Kind,
  (...args: Parameters<typeof write.insertFxItemAmounts>) => Promise<void>
> = {
  document: write.insertFxDocumentAmounts as never,
  line: write.insertFxDocumentLineAmounts as never,
  item: write.insertFxItemAmounts,
  settlement: write.insertFxSettlementAmounts as never,
  action: write.insertFxActionItemAmounts as never,
  unrealized: write.insertFxUnrealizedEntries as never,
  currency: write.insertJournalLineCurrency as never,
};
interface Context {
  readonly bare: { documentId: string; lineId: string };
  readonly local: string;
}
type Change = Record<string, unknown> | ((context: Context) => Record<string, unknown>);
const check = /CHECK constraint failed/u;
const fk = /FOREIGN KEY constraint failed/u;
const rate = { rateE8: usdRate.rateE8 + 1 };
const fresh = (key: string) => () => ({ [key]: randomUUID() });
// [label, table, change to its valid row (none = the valid row), expected rejection or null]
const steps: readonly [string, Kind, Change, RegExp | null][] = [
  ["document gross", "document", { grossAccMinor: 1 }, check],
  ["document → trade_documents", "document", fresh("documentId"), fk],
  ["document → fx_rates", "document", { version: 9 }, fk],
  ["document accounting currency", "document", { currency: "CNY" }, /foreign document currency/u],
  ["document other currency", "document", { currency: "EUR" }, /foreign document currency/u],
  ["document rate", "document", rate, /differs from its rate/u],
  ["document factor", "document", { factor: 100 }, /differs from its rate/u],
  ["document", "document", {}, null],
  ["line gross", "line", { grossAccMinor: 1 }, check],
  ["line → fx_document_amounts", "line", ({ bare }) => bare, fk],
  ["line → trade_document_lines", "line", { lineId: "NOPE" }, fk],
  ["line", "line", {}, null],
  ["item gross > 0", "item", { grossAccMinor: 0, netAccMinor: 0 }, check],
  ["item gross", "item", { grossAccMinor: 1 }, check],
  ["item → open_items", "item", fresh("itemId"), fk],
  ["item → fx_rates", "item", { version: 9 }, fk],
  [
    "item accounting currency",
    "item",
    ({ local }) => ({ itemId: local, currency: "CNY" }),
    /foreign item currency/u,
  ],
  ["item other currency", "item", { currency: "EUR" }, /foreign item currency/u],
  ["item rate", "item", rate, /differs from its rate/u],
  ["item", "item", {}, null],
  ["settlement realized", "settlement", { realizedAccMinor: 1 }, check],
  ["settlement → settlements", "settlement", fresh("settlementId"), fk],
  ["settlement → fx_rates", "settlement", { version: 9 }, fk],
  ["settlement currency", "settlement", { currency: "EUR" }, /need the item currency/u],
  ["settlement rate", "settlement", rate, /differs from its rate/u],
  ["settlement", "settlement", {}, null],
  ["action → trade_action_items", "action", fresh("actionId"), fk],
  ["action", "action", {}, null],
  ["unrealized kind", "unrealized", { sourceKind: "other" }, check],
  ["unrealized date", "unrealized", { effectiveDate: "2026-7-31" }, check],
  ["unrealized zero", "unrealized", { amountAccMinor: 0 }, check],
  ["unrealized → open_items", "unrealized", fresh("itemId"), fk],
  [
    "unrealized accounting item",
    "unrealized",
    ({ local }) => ({ itemId: local }),
    /needs a foreign item/u,
  ],
  ["unrealized", "unrealized", {}, null],
  ["currency debit", "currency", { debitTxnMinor: -1 }, check],
  ["currency credit", "currency", { creditTxnMinor: -1 }, check],
  ["currency → journal_lines", "currency", { lineNo: 1999 }, fk],
  [
    "currency accounting",
    "currency",
    { currency: "CNY" },
    /foreign currency and the line account/u,
  ],
  ["currency account", "currency", { account: "9999" }, /foreign currency and the line account/u],
  ["currency", "currency", {}, null],
];
const sideTables = [
  "fx_document_amounts",
  "fx_document_line_amounts",
  "fx_item_amounts",
  "fx_settlement_amounts",
  "fx_action_item_amounts",
  "fx_unrealized_entries",
  "journal_line_currency",
];

describe("the fx side tables (foreign_keys=ON)", () => {
  it("reject each constraint violation, accept valid rows and never change", async () => {
    const filename = await foreignLedger("constraints.sqlite");
    await withRaw(filename, async (db) => {
      expect(db.pragma("foreign_keys", { simple: true })).toBe(1);
      const valid = validRows(db);
      const context: Context = {
        bare: addForeignDocument(db),
        local: db
          .prepare("SELECT item_id FROM open_items WHERE currency='CNY' LIMIT 1")
          .pluck()
          .get() as string,
      };
      const c = rawConnection(db);
      for (const [label, kind, change, error] of steps) {
        const delta = typeof change === "function" ? change(context) : change;
        const row = { ...valid[kind], ...delta } as never;
        const step = inserts[kind](c, company, [row]);
        if (error === null) await expect(step, label).resolves.toBeUndefined();
        else await expect(step, label).rejects.toThrow(error);
      }
      for (const table of sideTables) {
        expect(db.prepare(`SELECT count(*) FROM ${table}`).pluck().get(), table).toBe(1);
        expect(() => db.exec(`UPDATE ${table} SET company_id=company_id`), table).toThrow(
          /immutable fx amounts/u,
        );
        expect(() => db.exec(`DELETE FROM ${table}`), table).toThrow(/immutable fx amounts/u);
      }
    });
  });
});
