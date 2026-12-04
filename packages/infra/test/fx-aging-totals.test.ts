// FX-05 acceptance 11 (D778): ageing totals as one group per currency — the accounting currency
// first, then each foreign currency with a balance by code — under party / side filters, paging,
// an empty scope and the 999-foreign-group limit. Foreign items with no FX-05 entry point (GBP, the
// limit's currencies) are written raw (fx-raw-currencies.ts).
import { describe, expect, it } from "vitest";
import type { TradeReportQuery, TradeReportScope } from "@erp/core/domain";
import { addSettlement, withRaw } from "./support/fx-amounts-fixture.ts";
import { addRawCurrencies, addRawForeignItem } from "./support/fx-raw-currencies.ts";
import { useInventoryLedger } from "./support/inventory-ledger.ts";
import { expectOracleParity } from "./support/trade-ageing-parity.ts";
import { fxActions } from "./support/fx-trade-actions.ts";
import {
  company,
  fxInvoice,
  fxLine,
  fxSteps,
  seedFxTradeTemplate,
} from "./support/fx-trade-fixture.ts";

const env = useInventoryLedger("erp-fx05-ageing", seedFxTradeTemplate);
const { ledger } = env;
const { postFx } = fxSteps(env);
const actions = fxActions(env);
/** The month-end report of September, so ageing does not depend on today. */
const report = (query: Partial<TradeReportQuery> = {}) =>
  ledger.service.report(company, { limit: 50, month: "2026-09", ...query });
const currencies = async (scope: TradeReportScope = {}) =>
  (await report(scope)).totals.map((group) => group.currency);

/** A V1 purchase of one RENT at `price`, or a C1 sale of `quantity` CONSULT at 100.00 (both V20). */
const purchase = (currency: string, price: string) =>
  fxInvoice("2026-07-01", [fxLine("L1", "RENT", price, "V20")], { currency });
const sale = (currency: string, quantity: string) =>
  fxInvoice("2026-07-01", [fxLine("L1", "CONSULT", "100.00", "V20", { quantity })], {
    side: "AR",
    party: "C1",
    currency,
  });
const post = async (command: ReturnType<typeof purchase>) =>
  (await postFx(command)).receipt.documentId;

/** EUR invoices, a credit, a part payment and an advance: every total field moves. */
async function postEurLedger() {
  await post(purchase("EUR", "100.00"));
  const invoice = await post(sale("EUR", "2"));
  await actions.credit(invoice, "2026-07-10", [{ sourceLineId: "L1", quantity: "1" }]);
  await actions.pay(invoice, "EUR", 5_000, "2026-07-15");
  await actions.advance("AP", "V1", "EUR", 3_000, "2026-07-20");
}
/** The pre-D778 `totals` of postEurLedger, recorded on main 6f870cd with the same fixture. */
const eurBefore = {
  invoiceGrossMinor: 31_000,
  notDue: 0,
  overdue1_30: 0,
  overdue31_60: 0,
  overdue61_90: 31_000,
  overdue91Plus: 0,
  creditGrossMinor: 12_000,
  advanceGrossMinor: 3_000,
};
/** FX-13a (D828): in the accounting currency the accounting balance is the gross balance. */
const eurAcc = { accGrossMinor: 46_000 };
const emptyGroup = (currency: string) => ({
  currency,
  ...Object.fromEntries([...Object.keys(eurBefore), "accGrossMinor"].map((key) => [key, 0])),
});

describe("FX-05 ageing totals by currency (D778)", () => {
  it("keeps EUR-only totals as one group equal to the pre-change totals", async () => {
    await postEurLedger();
    expect((await report()).totals).toEqual([{ currency: "EUR", ...eurBefore, ...eurAcc }]);
  });

  it("groups EUR, JPY and USD in their own minor units and drops the settled GBP item", async () => {
    await postEurLedger();
    await post(sale("USD", "2"));
    await post(purchase("JPY", "30000"));
    await withRaw(ledger.filename, (db) => {
      const gbp = addRawForeignItem(db, "GBP", 5_000);
      addSettlement(db, gbp, "2026-07-02", 5_000);
    });
    const { totals } = await report();
    expect(totals.map((group) => group.currency)).toEqual(["EUR", "JPY", "USD"]);
    expect(totals[0]).toEqual({ currency: "EUR", ...eurBefore, ...eurAcc });
    expect(totals[1]).toMatchObject({ invoiceGrossMinor: 36_000, creditGrossMinor: 0 });
    expect(totals[2]).toMatchObject({ invoiceGrossMinor: 24_000, advanceGrossMinor: 0 });
    expect(await currencies({ party: "C1" })).toEqual(["EUR", "USD"]);
    expect(await currencies({ side: "AP" })).toEqual(["EUR", "JPY"]);
    const first = await report({ limit: 1 });
    const { nextCursor, snapshot } = first;
    const second = await report({ limit: 1, cursor: nextCursor ?? "", snapshot });
    expect(second.items).not.toEqual(first.items);
    expect(second.totals).toEqual(first.totals);
    await withRaw(ledger.filename, (db) => expect(expectOracleParity(db)).toBeGreaterThan(0));
  });

  it("returns one all-zero EUR group for an empty scope", async () => {
    await post(sale("USD", "1"));
    expect((await report({ party: "V1" })).totals).toEqual([emptyGroup("EUR")]);
    expect((await report({ side: "AP" })).totals).toEqual([emptyGroup("EUR")]);
  });

  it("allows 999 foreign groups and rejects the 1,000th with FX_REPORT_CURRENCY_LIMIT", async () => {
    await post(purchase("EUR", "100.00"));
    await withRaw(ledger.filename, (db) => addRawCurrencies(db, 999));
    expect(await currencies()).toHaveLength(1_000);
    await withRaw(ledger.filename, (db) => addRawCurrencies(db, 1, 999));
    await expect(report()).rejects.toMatchObject({
      reason: "FX_REPORT_CURRENCY_LIMIT",
      params: { count: "1000" },
    });
  });
});
