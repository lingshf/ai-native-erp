// FX-06 acceptance 4 and 6: reversing foreign settlements restores H, realized and every U bucket of
// the reversed source only (fx design §6.4, §6.6); cancelling a foreign advance; and the cumulative
// H share after a reversal (D776).
// Every confirmed step checks the acceptance-10 reconciliation (fx-reconciliation-checkpoints.ts).
import type { TradeActionReceipt } from "@erp/core/domain";
import { describe, expect, it } from "vitest";
import { fxSettlementSteps, seedFxSettlementTemplate } from "./support/fx-settlement-steps.ts";
import { fxInvoice, fxLine } from "./support/fx-trade-fixture.ts";
import { useInventoryLedger } from "./support/inventory-ledger.ts";

const env = useInventoryLedger("erp-fx06-reversals", seedFxSettlementTemplate);
const steps = fxSettlementSteps(env, { checkpoints: true });
const { actionRows, buckets, heldLeft, journal, rate, releases, reverse, settle, unrealized } =
  steps;
const created = (receipt: TradeActionReceipt) =>
  receipt.changes.find((change) => change.before === null)?.after.itemId as string;
const mirror = (lines: unknown[][]) =>
  lines.map(([account, debit, credit]) => [account, credit, debit]);

/** An AR sale to C1 posted on 07-02 at `at`, of one line `unitPrice` × `quantity`. */
async function sale(at = "0.9", unitPrice = "1000.00", quantity = "1") {
  await rate("2026-07-02", at);
  const line = fxLine("L1", "CONSULT", unitPrice, "EXEMPT", { quantity });
  const posted = await steps.postFx(fxInvoice("2026-07-02", [line], { side: "AR", party: "C1" }));
  return posted.receipt.documentId;
}

describe("FX-06 settlement reversals (§6.4, §6.6)", () => {
  it("restores example 7a's buckets and negates the settlement row", async () => {
    await steps.saveSettings(1, "2026-07-01");
    const id = await sale();
    await unrealized(id, "6611", 2000, "2026-07-31");
    await unrealized(id, "6621", -1000, "2026-08-31");
    await rate("2026-09-10", "0.93");
    const paid = await settle("AR", "C1", "USD", "2026-09-10", [[id, 40000]]);
    const undone = await reverse(paid.command.paymentId, [id], "2026-09-15");
    expect(await journal(undone.entry)).toEqual(mirror(await journal(paid.entry)));
    expect(await buckets(id)).toEqual({ 6611: 2000, 6621: -1000 });
    expect(await actionRows(undone.receipt.actionId)).toEqual([
      { itemId: id, hist: -36000, unrealized: -400, realized: -1200 },
    ]);
    expect(await heldLeft(id)).toBe(90000);
  });

  it("negates a discounted receipt: hist −92000, U 0, realized −1000", async () => {
    await steps.saveSettings(1, "2026-07-01");
    await steps.discountTerms("2");
    const id = await sale("0.92");
    await rate("2026-07-06", "0.93");
    const paid = await settle("AR", "C1", "USD", "2026-07-06", [[id, 100000, true]]);
    const undone = await reverse(paid.command.paymentId, [id], "2026-07-07");
    expect(await actionRows(undone.receipt.actionId)).toEqual([
      { itemId: id, hist: -92000, unrealized: 0, realized: -1000 },
    ]);
    expect(await journal(undone.entry)).toEqual([
      ["1300", 92000, 0],
      ["1000", 0, 91140],
      ["4000", 0, 1860],
      ["6511", 1000, 0],
    ]);
    expect([(await steps.current(id)).remainingGross, await heldLeft(id)]).toEqual([100000, 92000]);
  });

  it("negates only the reversed settlement's releases when a later one also released", async () => {
    await steps.saveSettings(1, "2026-07-01");
    const id = await sale();
    await unrealized(id, "6611", 2000, "2026-07-31");
    await rate("2026-08-05", "0.93");
    const first = await settle("AR", "C1", "USD", "2026-08-05", [[id, 40000]]);
    const second = await settle("AR", "C1", "USD", "2026-08-06", [[id, 20000]]);
    expect(await releases(second.command.paymentId)).toEqual([
      { itemId: id, kind: "settlement", account: "6611", amount: -400 },
    ]);
    const undone = await reverse(first.command.paymentId, [id], "2026-08-07");
    expect(await releases(undone.receipt.actionId)).toEqual([
      { itemId: id, kind: expect.any(String), account: "6611", amount: 800 },
    ]);
    expect(await buckets(id)).toEqual({ 6611: 1600 });
  });
});

describe("FX-06 advance cancellation (§6.4)", () => {
  it("cancels an unapplied USD advance to a zero H balance with a mirrored journal", async () => {
    await steps.saveSettings(1, "2026-07-01");
    await rate("2026-07-03", "0.92");
    const received = await steps.advance("AR", "C1", "USD", 50000, "2026-07-03");
    const id = created(received.receipt);
    const cancelled = await steps.cancel(id, "2026-07-04");
    expect(await journal(cancelled.entry)).toEqual(mirror(await journal(received.entry)));
    expect(await steps.currencyLines(cancelled.entry)).toEqual(
      await steps.currencyLines(received.entry),
    );
    expect(await heldLeft(id)).toBe(0);
  });

  it("refuses to cancel an advance that still carries U, without writing", async () => {
    await steps.saveSettings(1, "2026-07-01");
    await rate("2026-07-03", "0.92");
    const id = created((await steps.advance("AR", "C1", "USD", 50000, "2026-07-03")).receipt);
    await unrealized(id, "6621", 1500, "2026-07-31");
    const before = await steps.allCounts();
    await expect(steps.cancel(id, "2026-08-04")).rejects.toEqual(
      expect.objectContaining({
        issue: expect.objectContaining({ path: "itemId", rule: "reference" }),
      }),
    );
    expect(await steps.allCounts()).toEqual(before);
  });
});

describe("FX-06 cumulative H after a reversal (D776)", () => {
  it("pays 0.95, reverses, pays 0.95 again and settles 0.05: H shares 86, 86, 4", async () => {
    await steps.saveSettings(1, "2026-07-01");
    const id = await sale("0.901", "0.05", "20");
    const hist = async (paymentId: string) => (await steps.settlementRows(paymentId))[0]?.hist;
    const first = await settle("AR", "C1", "USD", "2026-07-03", [[id, 95]]);
    expect(await hist(first.command.paymentId)).toBe(86);
    const undone = await reverse(first.command.paymentId, [id], "2026-07-04");
    expect((await actionRows(undone.receipt.actionId))[0]).toMatchObject({ hist: -86 });
    const again = await settle("AR", "C1", "USD", "2026-07-05", [[id, 95]]);
    expect(await hist(again.command.paymentId)).toBe(86);
    const rest = await settle("AR", "C1", "USD", "2026-07-06", [[id, 5]]);
    expect(await hist(rest.command.paymentId)).toBe(4);
    expect([await heldLeft(id), (await steps.current(id)).remainingGross]).toEqual([0, 0]);
  });
});
