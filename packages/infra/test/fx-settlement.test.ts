// FX-06 acceptance 1, 3 and 8: partial foreign settlements (fx design §6.2 example 3 and its AP
// mirror), U released per original bucket (§6.6 examples 7a and 7b) and a discounted receipt with
// its currency-note line set. Settings version 1 books realized to 6511 / 6521 (fictional codes).
// Every confirmed step checks the acceptance-10 reconciliation (fx-reconciliation-checkpoints.ts).
import { describe, expect, it } from "vitest";
import { fxSettlementSteps, seedFxSettlementTemplate } from "./support/fx-settlement-steps.ts";
import { fxInvoice, fxLine } from "./support/fx-trade-fixture.ts";
import { useInventoryLedger } from "./support/inventory-ledger.ts";

const env = useInventoryLedger("erp-fx06-settlement", seedFxSettlementTemplate);
const steps = fxSettlementSteps(env, { checkpoints: true });
const { buckets, glBalance, heldLeft, journal, postFx, rate, releases, settle, unrealized } = steps;
const usd = (side: "AR" | "AP", day: string, unitPrice = "1000.00") =>
  fxInvoice(
    day,
    [fxLine("L1", side === "AR" ? "CONSULT" : "RENT", unitPrice, "EXEMPT")],
    side === "AR" ? { side, party: "C1" } : {},
  );
/** A 1,000.00 USD item of `side` posted on 07-02 at 0.90 (H₀ 90000). */
async function item(side: "AR" | "AP" = "AR") {
  await rate("2026-07-02", "0.9");
  return (await postFx(usd(side, "2026-07-02"))).receipt.documentId;
}

describe("FX-06 partial settlement (§6.2 example 3)", () => {
  it("receives 400.00 then 600.00 USD, releasing U and booking realized each time", async () => {
    await steps.saveSettings(1, "2026-07-01");
    const control = await glBalance("1300");
    const id = await item();
    await unrealized(id, "6611", 2000, "2026-07-31");
    await rate("2026-08-05", "0.93");
    const first = await settle("AR", "C1", "USD", "2026-08-05", [[id, 40000]]);
    expect(await journal(first.entry)).toEqual([
      ["1300", 0, 36800],
      ["1000", 37200, 0],
      ["6611", 800, 0],
      ["6511", 0, 1200],
    ]);
    const paymentId = first.command.paymentId;
    const row = { itemId: id, hist: 36000, unrealized: 800, paid: 37200, discount: 0 };
    expect(await steps.settlementRows(paymentId)).toEqual([{ ...row, realized: 1200 }]);
    expect(await releases(paymentId)).toEqual([
      { itemId: id, kind: "settlement", account: "6611", amount: -800 },
    ]);
    expect(first.receipt.fx).toEqual(first.preview.fx);
    expect(first.receipt.fx).toMatchObject({ settingsRevision: 1, items: [{ itemId: id }] });
    await unrealized(id, "6611", 1800, "2026-08-31");
    await rate("2026-09-05", "0.95");
    const second = await settle("AR", "C1", "USD", "2026-09-05", [[id, 60000]]);
    expect(await steps.settlementRows(second.command.paymentId)).toEqual([
      { itemId: id, hist: 54000, unrealized: 3000, paid: 57000, discount: 0, realized: 3000 },
    ]);
    expect([await heldLeft(id), await buckets(id), await glBalance("1300")]).toEqual([
      0,
      {},
      control,
    ]);
  });

  it("pays the AP mirror, debiting the realized loss 6521", async () => {
    await steps.saveSettings(1, "2026-07-01");
    const id = await item("AP");
    await unrealized(id, "6621", 2000, "2026-07-31");
    await rate("2026-08-05", "0.93");
    const paid = await settle("AP", "V1", "USD", "2026-08-05", [[id, 40000]]);
    expect(await journal(paid.entry)).toEqual([
      ["2100", 36800, 0],
      ["1000", 0, 37200],
      ["6621", 0, 800],
      ["6521", 1200, 0],
    ]);
  });
});

describe("FX-06 U buckets (§6.6)", () => {
  it("example 7a releases the gain and the loss bucket to their own accounts", async () => {
    await steps.saveSettings(1, "2026-07-01");
    const id = await item();
    await unrealized(id, "6611", 2000, "2026-07-31");
    await unrealized(id, "6621", -1000, "2026-08-31");
    await rate("2026-09-10", "0.93");
    const paid = await settle("AR", "C1", "USD", "2026-09-10", [[id, 40000]]);
    expect(await journal(paid.entry)).toEqual([
      ["1300", 0, 36400],
      ["1000", 37200, 0],
      ["6611", 800, 0],
      ["6621", 0, 400],
      ["6511", 0, 1200],
    ]);
    expect(await buckets(id)).toEqual({ 6611: 1200, 6621: -600 });
    expect([await glBalance("6611"), await glBalance("6621")]).toEqual([-1200, 600]);
  });

  it("example 7b books realized to version 2 and releases both versions' buckets", async () => {
    await steps.saveSettings(1, "2026-07-01");
    await steps.saveSettings(2, "2026-08-15");
    const id = await item();
    await unrealized(id, "6611", 2000, "2026-07-31");
    await unrealized(id, "6612", 3000, "2026-08-31");
    await rate("2026-09-10", "0.96");
    const paid = await settle("AR", "C1", "USD", "2026-09-10", [[id, 40000]]);
    expect(await journal(paid.entry)).toEqual([
      ["1300", 0, 38000],
      ["1000", 38400, 0],
      ["6611", 800, 0],
      ["6612", 1200, 0],
      ["6512", 0, 2400],
    ]);
    expect(paid.receipt.fx?.settingsRevision).toBe(2);
    expect(await buckets(id)).toEqual({ 6611: 1200, 6612: 1800 });
    expect([await glBalance("6611"), await glBalance("6612")]).toEqual([-1200, -1800]);
  });
});

describe("FX-06 discount and currency notes (acceptance 8)", () => {
  it("converts cash and discount at the receipt rate: P 93000, realized 1000", async () => {
    await steps.saveSettings(1, "2026-07-01");
    await steps.discountTerms("2");
    await rate("2026-07-02", "0.92");
    await rate("2026-07-06", "0.93");
    const id = (await postFx(usd("AR", "2026-07-02"))).receipt.documentId;
    const paid = await settle("AR", "C1", "USD", "2026-07-06", [[id, 100000, true]]);
    expect([paid.receipt.cash, paid.receipt.discount]).toEqual([98000, 2000]);
    expect(await journal(paid.entry)).toEqual([
      ["1300", 0, 92000],
      ["1000", 91140, 0],
      ["4000", 1860, 0],
      ["6511", 0, 1000],
    ]);
    expect(await steps.settlementRows(paid.command.paymentId)).toEqual([
      { itemId: id, hist: 92000, unrealized: 0, paid: 93000, discount: 1860, realized: 1000 },
    ]);
    expect(paid.receipt.fx?.items).toEqual([
      {
        itemId: id,
        histAccMinor: 92000,
        unrealizedAccMinor: 0,
        realizedAccMinor: 1000,
        realizedEffect: "gain",
        paidAccMinor: 93000,
        discountAccMinor: 1860,
      },
    ]);
    expect(await steps.currencyLines(paid.entry)).toEqual([1, 3]);
  });

  it("writes a currency note on a USD cash line, none on the U and realized lines", async () => {
    await steps.saveSettings(1, "2026-07-01");
    await steps.useCash("REC", "1010");
    const id = await item();
    await unrealized(id, "6611", 2000, "2026-07-31");
    await rate("2026-08-05", "0.93");
    const paid = await settle("AR", "C1", "USD", "2026-08-05", [[id, 40000]]);
    const lines = await steps.entryLines(paid.entry);
    expect(
      lines.map(({ account, currency, debitTxn, creditTxn }) => [
        account,
        currency,
        debitTxn,
        creditTxn,
      ]),
    ).toEqual([
      ["1300", "USD", 0, 40000],
      ["1010", "USD", 40000, 0],
      ["6611", null, null, null],
      ["6511", null, null, null],
    ]);
  });
});
