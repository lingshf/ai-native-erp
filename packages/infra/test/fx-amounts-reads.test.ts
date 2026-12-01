// FX-04 acceptance 4 (fx design §9, §13.1, §13.4): the accounting-currency reads follow
// H₀ − H consumed + U at any cutoff, bucket U by account and find items without a side row.
import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import * as write from "../src/storage/fx-amounts.ts";
import * as read from "../src/storage/fx-amounts-reads.ts";
import {
  addAction,
  addForeignItem,
  addSettlement,
  rawConnection,
  usdRate,
  withRaw,
} from "./support/fx-amounts-fixture.ts";
import { foreignLedgers } from "./support/fx-amounts-ledger.ts";

const company = "DEFAULT";
const foreignLedger = foreignLedgers("reads");
describe("the accounting-currency reads", () => {
  it("follow H₀ − H consumed + U and bucket U at any cutoff", async () => {
    const filename = await foreignLedger("reads.sqlite");
    await withRaw(filename, async (db) => {
      const c = rawConnection(db);
      const item = addForeignItem(db);
      const first = addSettlement(db, item, "2026-08-10", 5143);
      const second = addSettlement(db, item, "2026-09-10", 2571);
      const cancel = addAction(db, item, "2026-09-15");
      await write.insertFxItemAmounts(c, company, [
        { itemId: item, ...usdRate, grossAccMinor: 90000, netAccMinor: 90000, taxAccMinor: 0 },
      ]);
      const share = (settlementId: string, hist: number) => ({
        settlementId,
        itemId: item,
        ...usdRate,
        histAccMinor: hist,
        unrealizedAccMinor: 0,
        paidAccMinor: hist,
        discountAccMinor: 0,
        realizedAccMinor: 0,
      });
      await write.insertFxSettlementAmounts(c, company, [
        share(first, 36000),
        share(second, 18000),
      ]);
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
          plAccount: "6610",
          effectiveDate: "2026-07-31",
          amountAccMinor: 2000,
        },
        {
          ...entry,
          sourceId: randomUUID(),
          plAccount: "6620",
          effectiveDate: "2026-08-31",
          amountAccMinor: -1000,
        },
      ]);

      const balances = await Promise.all(
        ["2026-07-31", "2026-08-31", "2026-09-10", "2026-09-15"].map((cutoff) =>
          read.fxItemBalance(c, company, item, cutoff),
        ),
      );
      expect(balances).toEqual([92000, 55000, 37000, 55000]);
      expect(await read.fxUnrealizedBuckets(c, company, item, "2026-08-31")).toEqual([
        { plAccount: "6610", dimensionKey: "{}", amountAccMinor: 2000 },
        { plAccount: "6620", dimensionKey: "{}", amountAccMinor: -1000 },
      ]);
      expect(await read.fxItemHeld(c, company, item)).toEqual({ ...usdRate, grossAccMinor: 90000 });
      expect(await read.fxItemConsumed(c, company, item, "2026-09-10")).toBe(54000);
      expect(await read.fxItemConsumed(c, company, item, "2026-09-15")).toBe(36000);

      const missing = addForeignItem(db, { date: "2026-08-01" });
      expect(await read.fxItemsMissingSource(c, company, "2026-07-31", {})).toEqual([]);
      expect(await read.fxItemsMissingSource(c, company, "2026-08-31", {})).toEqual([missing]);
      expect(await read.fxItemBalance(c, company, missing, "2026-08-31")).toBeNull();
      expect(await read.fxItemHeld(c, company, missing)).toBeNull();
    });
  });
});
