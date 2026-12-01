// FX-06 acceptance 10: AP and AR reconcile after every foreign settlement and action; the U
// fixture's journal is not a TRADE source, so it stays in otherSourceMinor at its fixture amount.
import { describe, expect, it } from "vitest";
import { fxSettlementSteps, seedFxSettlementTemplate } from "./support/fx-settlement-steps.ts";
import { company, fxInvoice, fxLine } from "./support/fx-trade-fixture.ts";
import { useInventoryLedger } from "./support/inventory-ledger.ts";

const env = useInventoryLedger("erp-fx06-reconciliation", seedFxSettlementTemplate);
const { ledger } = env;
const steps = fxSettlementSteps(env);

/** otherSourceMinor by control account where it is not 0, after checking every difference is 0. */
async function reconciled() {
  const { rows } = await ledger.service.reconciliation(company);
  expect(rows.map((row) => [row.account, row.differenceMinor])).toEqual(
    rows.map((row) => [row.account, 0]),
  );
  return Object.fromEntries(
    rows
      .filter((row) => row.otherSourceMinor !== 0)
      .map((row) => [row.account, row.otherSourceMinor]),
  );
}

describe("FX-06 reconciliation of foreign settlements and actions (acceptance 10)", () => {
  it("reconciles every step, keeping the U fixture in otherSourceMinor", async () => {
    await steps.saveSettings(1, "2026-07-01");
    await steps.rate("2026-07-02", "0.9");
    const usd = fxInvoice("2026-07-02", [fxLine("L1", "CONSULT", "1000.00", "EXEMPT")], {
      side: "AR",
      party: "C1",
    });
    const sale = (await steps.postFx(usd)).receipt.documentId;
    await steps.rate("2026-07-03", "0.92");
    const received = (await steps.advance("AR", "C1", "USD", 50000, "2026-07-03")).receipt;
    const advanceId = received.changes[0]?.after.itemId as string;
    expect(await reconciled()).toEqual({});
    await steps.unrealized(sale, "6611", 5000, "2026-07-31");
    await steps.unrealized(advanceId, "6621", 1500, "2026-07-31");
    const fixture = { 1300: 5000, 2300: -1500 };
    expect(await reconciled()).toEqual(fixture);
    const applied = await steps.apply(advanceId, sale, 50000, "2026-08-05");
    expect(await reconciled()).toEqual(fixture);
    await steps.reverse(applied.receipt.actionId, [advanceId, sale], "2026-08-06");
    expect(await reconciled()).toEqual(fixture);
    await steps.rate("2026-08-10", "0.93");
    const paid = await steps.settle("AR", "C1", "USD", "2026-08-10", [[sale, 40000]]);
    expect(await reconciled()).toEqual(fixture);
    await steps.reverse(paid.command.paymentId, [sale], "2026-08-11");
    expect(await reconciled()).toEqual(fixture);
  });

  it("has no other-source amount without a U fixture (example 4, AP mirror, advances)", async () => {
    await steps.saveSettings(1, "2026-07-01");
    await steps.rate("2026-07-02", "0.9");
    const bill = (
      await steps.postFx(fxInvoice("2026-07-02", [fxLine("L1", "RENT", "1000.00", "EXEMPT")]))
    ).receipt.documentId;
    await steps.rate("2026-07-03", "0.92");
    const prepaid = (await steps.advance("AP", "V1", "USD", 50000, "2026-07-03")).receipt;
    expect(await reconciled()).toEqual({});
    await steps.apply(prepaid.changes[0]?.after.itemId as string, bill, 50000, "2026-08-05");
    expect(await reconciled()).toEqual({});
    const cancelled = await steps.advance("AR", "C1", "USD", 100, "2026-07-03");
    await steps.cancel(cancelled.receipt.changes[0]?.after.itemId as string, "2026-07-04");
    expect(await reconciled()).toEqual({});
  });
});
