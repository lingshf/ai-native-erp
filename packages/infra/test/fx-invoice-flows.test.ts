// FX-05 acceptance 6, 9 and 10: invoicing a USD order at each invoice's own rate, the guard that
// keeps foreign open items out of applications, cancellations and reversals until FX-06, and
// AP / AR reconciliation after foreign invoices and credits.
import { describe, expect, it } from "vitest";
import { withoutTrigger, withRaw } from "./support/fx-amounts-fixture.ts";
import { useInventoryLedger } from "./support/inventory-ledger.ts";
import { fxActions } from "./support/fx-trade-actions.ts";
import {
  company,
  fxInvoice,
  fxLine,
  fxSteps,
  seedFxTradeTemplate,
} from "./support/fx-trade-fixture.ts";
import { order, orderLine } from "./support/trade-ledger.ts";

const env = useInventoryLedger("erp-fx05-flows", seedFxTradeTemplate);
const { ledger } = env;
const { addRate, allCounts, postFx } = fxSteps(env);
const actions = fxActions(env);
const rejected = (path: string, rule: string) =>
  expect.objectContaining({ issue: expect.objectContaining({ path, rule }) });
/** An AR sale to C1 of `quantity` CONSULT at 100.00 under V20. */
const sale = (day: string, currency = "USD", quantity = "1") =>
  fxInvoice(day, [fxLine("L1", "CONSULT", "100.00", "V20", { quantity })], {
    side: "AR",
    party: "C1",
    currency,
  });
const posted = async (day: string, currency = "USD", quantity = "1") =>
  (await postFx(sale(day, currency, quantity))).receipt.documentId;

describe("FX-05 order invoicing (§5.3)", () => {
  const onOrder = (day: string, quantity: string, currency = "USD") =>
    fxInvoice(day, [fxLine("L1", "RENT", "100.00", "V20", { orderLineId: "OL1", quantity })], {
      orderId: "PO-USD",
      currency,
    });

  it("converts each invoice of a USD order at its own business day's rate", async () => {
    await ledger.service.createOrder(
      order({
        orderId: "PO-USD",
        currency: "USD",
        orderDate: "2026-07-01",
        lines: [{ ...orderLine("OL1", "10", "100.00"), taxCode: "V20" }],
      }),
    );
    await addRate({
      type: "spot",
      currency: "USD",
      validFrom: "2026-07-05",
      rate: "0.95",
      factor: 1,
    });
    await expect(ledger.service.preview(onOrder("2026-07-06", "4", "EUR"))).rejects.toEqual(
      rejected("orderId", "order"),
    );
    const first = (await postFx(onOrder("2026-07-06", "4"))).receipt.fx;
    const second = (await postFx(onOrder("2026-08-02", "6"))).receipt.fx;
    // 480.00 USD at 0.95 and 720.00 USD at 0.90.
    expect(first).toMatchObject({ grossAccMinor: 45600, rate: { validFrom: "2026-07-05" } });
    expect(second).toMatchObject({ grossAccMinor: 64800, rate: { validFrom: "2026-08-01" } });
  });
});

describe("FX-05 action guard (until FX-06)", () => {
  it("refuses applying and cancelling a foreign item, paying it and a USD advance, without writing", async () => {
    const usd = await posted("2026-07-03");
    const other = await posted("2026-07-03");
    const before = await allCounts();
    await expect(actions.apply(usd, other, 100, "2026-07-10")).rejects.toEqual(
      rejected("sourceId", "currency"),
    );
    await expect(actions.cancel(usd, "2026-07-10")).rejects.toEqual(rejected("itemId", "currency"));
    await expect(actions.pay(usd, "USD", 100, "2026-07-10")).rejects.toEqual(
      rejected("currency", "currency"),
    );
    await expect(actions.advance("AR", "C1", "USD", 100, "2026-07-10")).rejects.toEqual(
      rejected("currency", "currency"),
    );
    expect(await allCounts()).toEqual(before);
  });

  it("refuses reversing a settlement that holds a foreign item", async () => {
    const item = await posted("2026-07-03", "EUR");
    const payment = await actions.pay(item, "EUR", 5000, "2026-07-10");
    // No foreign settlement exists before FX-06: relabel the settled item as one would be.
    await withRaw(ledger.filename, (raw) =>
      withoutTrigger(raw, "open_items_balance_only", () =>
        raw.prepare("UPDATE open_items SET currency='USD' WHERE item_id=?").run(item),
      ),
    );
    const before = await allCounts();
    await expect(actions.reverse(payment, [item], "2026-07-11")).rejects.toEqual(
      rejected("items.0.itemId", "currency"),
    );
    expect(await allCounts()).toEqual(before);
  });

  it("still applies, cancels, pays and reverses accounting-currency items", async () => {
    const items: string[] = [];
    for (let n = 0; n < 4; n++) items.push(await posted("2026-07-03", "EUR", "2"));
    const [invoice, target, cancelled, paid] = items;
    const credit = await actions.credit(invoice as string, "2026-07-04", [
      { sourceLineId: "L1", quantity: "1" },
    ]);
    await actions.apply(credit.receipt.actionId, target as string, 6000, "2026-07-05");
    await actions.cancel(cancelled as string, "2026-07-05");
    const payment = await actions.pay(paid as string, "EUR", 6000, "2026-07-06");
    await actions.reverse(payment, [paid as string], "2026-07-07");
    expect((await actions.advance("AR", "C1", "EUR", 100, "2026-07-07")).receipt.gross).toBe(100);
  });
});

describe("FX-05 reconciliation (FX-AC-15)", () => {
  it("keeps AP and AR at a zero difference after foreign invoices and credits", async () => {
    const before = await ledger.service.reconciliation(company);
    const usdSale = await posted("2026-08-03", "USD", "5");
    await actions.credit(usdSale, "2026-08-04", [{ sourceLineId: "L1", quantity: "2" }]);
    const purchase = await postFx(
      fxInvoice("2026-08-03", [fxLine("L1", "BOLT", "500.00", "ND10")]),
    );
    await actions.credit(purchase.receipt.documentId, "2026-08-05", [
      { sourceLineId: "L1", quantity: "1", movement: "return" },
    ]);
    const after = await ledger.service.reconciliation(company);
    const other = (rows: typeof after.rows) =>
      rows.map(({ account, otherSourceMinor }) => ({ account, otherSourceMinor }));
    expect(after.rows.map(({ account, differenceMinor }) => [account, differenceMinor])).toEqual(
      after.rows.map(({ account }) => [account, 0]),
    );
    expect(other(after.rows)).toEqual(other(before.rows));
  });
});
