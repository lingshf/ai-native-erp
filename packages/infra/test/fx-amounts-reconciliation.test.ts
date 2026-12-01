// FX-04 acceptance 5 (FX-AC-15, accounting-currency part): beside the accounting-currency
// invoices, a foreign AP item enters the subledger at its accounting-currency balance
// H₀ − H consumed + U, and with the GL entries FX-05/06 will post (written here directly) the
// difference stays what the accounting-currency ledger alone shows at every cutoff.
import { randomUUID } from "node:crypto";
import Database from "better-sqlite3";
import { describe, expect, it } from "vitest";
import * as write from "../src/storage/fx-amounts.ts";
import { tradeReportingRepository } from "../src/storage/trade-reporting.ts";
import {
  addAction,
  addForeignItem,
  addSettlement,
  rawConnection,
  usdRate,
  withRaw,
} from "./support/fx-amounts-fixture.ts";
import { foreignLedgers, postTradeJournal } from "./support/fx-amounts-ledger.ts";

const company = "DEFAULT";
const foreignLedger = foreignLedgers("reconciliation");
const cutoffs = ["2026-07-31", "2026-08-31", "2026-09-10", "2026-09-15"];
// Credit balance of the foreign item on 2100 at each cutoff (acceptance 4's figures).
const foreignBalances = [92000, 55000, 37000, 55000];

/** The acceptance-4 item: H₀ 90000, H 36000 and 18000, restored 18000, U +2000 and −1000. */
async function addFxItem(db: Database.Database): Promise<void> {
  const c = rawConnection(db);
  const item = addForeignItem(db);
  const settlements = [addSettlement(db, item, "2026-08-10", 5143)];
  settlements.push(addSettlement(db, item, "2026-09-10", 2571));
  const cancel = addAction(db, item, "2026-09-15");
  await write.insertFxItemAmounts(c, company, [
    { itemId: item, ...usdRate, grossAccMinor: 90000, netAccMinor: 90000, taxAccMinor: 0 },
  ]);
  await write.insertFxSettlementAmounts(
    c,
    company,
    settlements.map((settlementId, index) => ({
      settlementId,
      itemId: item,
      ...usdRate,
      histAccMinor: [36000, 18000][index] as number,
      unrealizedAccMinor: 0,
      paidAccMinor: [36000, 18000][index] as number,
      discountAccMinor: 0,
      realizedAccMinor: 0,
    })),
  );
  await write.insertFxActionItemAmounts(c, company, [
    {
      actionId: cancel,
      itemId: item,
      histAccMinor: -18000,
      unrealizedAccMinor: 0,
      realizedAccMinor: 0,
    },
  ]);
  const entry = { itemId: item, sourceKind: "revaluation" as const, dimensionKey: "{}" };
  await write.insertFxUnrealizedEntries(c, company, [
    {
      ...entry,
      sourceId: randomUUID(),
      plAccount: "5000",
      effectiveDate: "2026-07-31",
      amountAccMinor: 2000,
    },
    {
      ...entry,
      sourceId: randomUUID(),
      plAccount: "5000",
      effectiveDate: "2026-08-31",
      amountAccMinor: -1000,
    },
  ]);
}

/** The GL side of the same events: [date, credit to 2100 in major units (negative = debit)]. */
const postings: readonly [string, number][] = [
  ["2026-07-01", 900],
  ["2026-07-31", 20],
  ["2026-08-10", -360],
  ["2026-08-31", -10],
  ["2026-09-10", -180],
  ["2026-09-15", 180],
];
async function postFxEntries(filename: string): Promise<void> {
  for (const [date, credit] of postings) {
    const amount = Math.abs(credit).toFixed(2);
    const lines: [string, string, string][] =
      credit > 0
        ? [
            ["5000", amount, "0"],
            ["2100", "0", amount],
          ]
        : [
            ["2100", amount, "0"],
            ["1000", "0", amount],
          ];
    await postTradeJournal(filename, date, lines);
  }
}

async function reconcile(filename: string, cutoff: string) {
  const db = new Database(filename, { readonly: true });
  try {
    const rows = await tradeReportingRepository(rawConnection(db)).tradeReconciliation(
      company,
      cutoff,
    );
    return rows.find(({ account }) => account === "2100");
  } finally {
    db.close();
  }
}

describe("reconciliation with a foreign item", () => {
  it("adds the item's accounting-currency balance to the subledger and keeps the difference", async () => {
    const plain = await foreignLedger("plain.sqlite");
    const foreign = await foreignLedger("foreign.sqlite");
    await withRaw(foreign, addFxItem);
    await postFxEntries(foreign);
    for (const [index, cutoff] of cutoffs.entries()) {
      const before = await reconcile(plain, cutoff);
      const after = await reconcile(foreign, cutoff);
      const balance = foreignBalances[index] as number;
      expect(before?.differenceMinor, cutoff).toBe(0);
      expect(after, cutoff).toEqual({
        ...before,
        subledgerMinor: (before?.subledgerMinor ?? 0) - balance,
        glMinor: (before?.glMinor ?? 0) - balance,
        tradeGlMinor: (before?.tradeGlMinor ?? 0) - balance,
      });
    }
  });
});
