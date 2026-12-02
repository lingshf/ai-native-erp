// FX-13a acceptance a1–a3 (D828): the ageing rows' accounting-currency balance, its totals per
// currency and across currencies, and their agreement with the reconciliation's subledger.
import { describe, expect, it } from "vitest";
import type { TradeReportItem } from "@erp/core/domain";
import { tradeReportingRepository } from "../src/storage/trade-reporting.ts";
import { rawConnection, withRaw } from "./support/fx-amounts-fixture.ts";
import { postAgeingFixture } from "./support/fx-ageing-accounting.ts";
import { seedFxSettlementTemplate } from "./support/fx-settlement-steps.ts";
import { company } from "./support/fx-trade-fixture.ts";
import { useInventoryLedger } from "./support/inventory-ledger.ts";

const env = useInventoryLedger("erp-fx13a-ageing", seedFxSettlementTemplate);
const report = (scope = {}) =>
  env.ledger.service.report(company, { limit: 50, month: "2026-07", ...scope });
const row = (items: readonly TradeReportItem[], id: string) =>
  items.find((item) => item.documentId === id);
/** One item at an arbitrary cutoff, read from the repository (the service reads month ends). */
const itemAt = (id: string, cutoff: string) =>
  withRaw(env.ledger.filename, (db) =>
    tradeReportingRepository(rawConnection(db)).tradeReportItem(company, id, cutoff, cutoff),
  );

describe("FX-13a ageing in the accounting currency (D828)", () => {
  it("a1: gives each row H left plus the U at the cutoff, and own items their gross", async () => {
    const ids = await postAgeingFixture(env);
    const { items } = await report();
    expect(row(items, ids.eurInvoice)).toMatchObject({
      remainingGrossMinor: 12_000,
      remainingAccGrossMinor: 12_000,
    });
    // H₀ 912.35 (1,000.00 at 0.91234567) less the 364.94 the 400.00 settlement consumed is 547.41;
    // the 07-31 revaluation adds U 4.59 so the 600.00 left is 552.00 at 0.92.
    expect(row(items, ids.usdInvoice)).toMatchObject({
      remainingGrossMinor: 60_000,
      remainingAccGrossMinor: 55_200,
    });
    expect((await itemAt(ids.usdInvoice, "2026-07-30"))?.remainingAccGrossMinor).toBe(54_741);
    expect((await itemAt(ids.usdInvoice, "2026-07-31"))?.remainingAccGrossMinor).toBe(55_200);
    expect(row(items, ids.arAdvance)?.remainingAccGrossMinor).toBe(18_400);
    expect(row(items, ids.apAdvance)?.remainingAccGrossMinor).toBe(27_600);
  });

  it("a2: adds the rows up per currency, advances included, and across currencies", async () => {
    await postAgeingFixture(env);
    const { items, totals, accountingTotal } = await report();
    for (const group of totals) {
      const rows = items.filter((item) => item.currency === group.currency);
      expect(group.accGrossMinor).toBe(rows.reduce((sum, r) => sum + r.remainingAccGrossMinor, 0));
    }
    expect(totals.map(({ currency, accGrossMinor }) => [currency, accGrossMinor])).toEqual([
      ["EUR", 12_000],
      ["USD", 101_200],
    ]);
    expect(accountingTotal).toEqual({ currency: "EUR", grossMinor: 113_200 });
  });

  it("a3: matches the reconciliation's subledger per side at the same cutoff", async () => {
    await postAgeingFixture(env);
    const { rows } = await env.ledger.service.reconciliation(company, "2026-07");
    for (const side of ["AR", "AP"] as const) {
      const { items, accountingTotal } = await report({ side });
      // The subledger is debit minus credit: +1 for AR invoices and AP advances or credits, −1
      // otherwise. Each control account here holds one kind, so the sign of its first row turns
      // its subledger back into the report's unsigned balance.
      const accounts = [...new Set(items.map((item) => item.controlAccount))];
      const unsigned = accounts.map((account) => {
        const first = items.find((item) => item.controlAccount === account);
        const held = items.filter((item) => item.controlAccount === account);
        expect(held.every((item) => item.kind === first?.kind)).toBe(true);
        const debit = (side === "AR") === (first?.kind === "invoice");
        const subledger = rows.find((r) => r.account === account)?.subledgerMinor ?? NaN;
        return debit ? subledger : -subledger;
      });
      expect(accounts.length).toBe(2);
      expect(accountingTotal.grossMinor).toBe(unsigned.reduce((sum, value) => sum + value, 0));
    }
  });
});
