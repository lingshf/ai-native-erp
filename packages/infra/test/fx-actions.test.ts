// FX-06 acceptance 2 and the example-5 reversal of acceptance 4: applications of advances and credit
// notes to foreign invoices (fx design §6.4 examples 4–6, D776) and their mirror on reversal.
// Every confirmed step checks the acceptance-10 reconciliation (fx-reconciliation-checkpoints.ts).
import type { TradeActionReceipt } from "@erp/core/domain";
import { describe, expect, it } from "vitest";
import { fxSettlementSteps, seedFxSettlementTemplate } from "./support/fx-settlement-steps.ts";
import { fxInvoice, fxLine } from "./support/fx-trade-fixture.ts";
import { useInventoryLedger } from "./support/inventory-ledger.ts";

const env = useInventoryLedger("erp-fx06-actions", seedFxSettlementTemplate);
const steps = fxSettlementSteps(env, { checkpoints: true });
const { actionRows, apply, buckets, heldLeft, journal, postFx, rate, releases, unrealized } = steps;
const party = (side: "AR" | "AP") => (side === "AR" ? "C1" : "V1");
/** The item the action created (an advance or a credit note). */
const created = (receipt: TradeActionReceipt) =>
  receipt.changes.find((change) => change.before === null)?.after.itemId as string;
const remaining = async (itemId: string) => (await steps.current(itemId)).remainingGross;

/** A USD item of `side` posted on 07-02 at `at` from `lines` (default one 1,000.00 line). */
async function invoice(side: "AR" | "AP", at = "0.9", lines?: ReturnType<typeof fxLine>[]) {
  await rate("2026-07-02", at);
  const product = side === "AR" ? "CONSULT" : "RENT";
  const body = lines ?? [fxLine("L1", product, "1000.00", "EXEMPT")];
  const options = side === "AR" ? { side, party: "C1" } : {};
  return (await postFx(fxInvoice("2026-07-02", body, options))).receipt.documentId;
}
/** A 500.00 USD advance of `side` received on 07-03 at 0.92 (H 46000). */
async function prepaid(side: "AR" | "AP") {
  await rate("2026-07-03", "0.92");
  return created((await steps.advance(side, party(side), "USD", 50000, "2026-07-03")).receipt);
}
/** A credit note for `quantity` of line L1 of `invoiceId` on 08-03. */
async function credit(invoiceId: string, quantity = "1") {
  const command = {
    company: "DEFAULT",
    actionId: crypto.randomUUID(),
    accountingDate: "2026-08-03",
    documentDate: "2026-08-03",
    taxDate: "2026-08-03",
    kind: "credit" as const,
    invoiceId,
    revision: (await steps.current(invoiceId)).revision,
    lines: [{ sourceLineId: "L1", quantity }],
  };
  return created((await steps.act(command)).receipt);
}

describe("FX-06 advance applications (§6.4 examples 4–6)", () => {
  it("example 4 credits the realized gain 1000, and its AP mirror debits the loss", async () => {
    await steps.saveSettings(1, "2026-07-01");
    const [sale, received] = [await invoice("AR"), await prepaid("AR")];
    const applied = await apply(received, sale, 50000, "2026-08-05");
    expect(await journal(applied.entry)).toEqual([
      ["2300", 46000, 0],
      ["1300", 0, 45000],
      ["6511", 0, 1000],
    ]);
    expect(await actionRows(applied.receipt.actionId)).toEqual(
      expect.arrayContaining([
        { itemId: received, hist: 46000, unrealized: 0, realized: 0 },
        { itemId: sale, hist: 45000, unrealized: 0, realized: 1000 },
      ]),
    );
    const [bill, paid] = [await invoice("AP"), await prepaid("AP")];
    const mirrored = await apply(paid, bill, 50000, "2026-08-05");
    expect(await journal(mirrored.entry)).toEqual([
      ["1250", 0, 46000],
      ["2100", 45000, 0],
      ["6521", 1000, 0],
    ]);
  });

  it("example 5 releases both items' U, then its reversal restores them", async () => {
    await steps.saveSettings(1, "2026-07-01");
    const [sale, received] = [await invoice("AR"), await prepaid("AR")];
    await unrealized(sale, "6611", 5000, "2026-07-31");
    await unrealized(received, "6621", 1500, "2026-07-31");
    const applied = await apply(received, sale, 50000, "2026-08-05");
    const lines = await journal(applied.entry);
    expect(lines).toEqual([
      ["2300", 47500, 0],
      ["1300", 0, 47500],
      ["6621", 0, 1500],
      ["6611", 2500, 0],
      ["6511", 0, 1000],
    ]);
    const state = async () => ({
      sale: [await heldLeft(sale), await buckets(sale), await remaining(sale)],
      received: [await heldLeft(received), await buckets(received), await remaining(received)],
    });
    expect(await state()).toEqual({
      sale: [45000, { 6611: 2500 }, 50000],
      received: [0, {}, 0],
    });
    const undone = await steps.reverse(applied.receipt.actionId, [received, sale], "2026-08-06");
    expect(await journal(undone.entry)).toEqual(
      lines.map(([a, debit, credit]) => [a, credit, debit]),
    );
    expect(await steps.currencyLines(undone.entry)).toEqual(
      await steps.currencyLines(applied.entry),
    );
    const negated = (await releases(applied.receipt.actionId)).map((row) => ({
      ...row,
      amount: -row.amount,
      kind: expect.any(String),
    }));
    expect(await releases(undone.receipt.actionId)).toEqual(negated);
    expect(await state()).toEqual({
      sale: [90000, { 6611: 5000 }, 100000],
      received: [46000, { 6621: 1500 }, 50000],
    });
  });

  it("example 6 mirrors example 5 for payables", async () => {
    await steps.saveSettings(1, "2026-07-01");
    const [bill, paid] = [await invoice("AP"), await prepaid("AP")];
    await unrealized(bill, "6621", 5000, "2026-07-31");
    await unrealized(paid, "6611", 1500, "2026-07-31");
    const applied = await apply(paid, bill, 50000, "2026-08-05");
    expect(await journal(applied.entry)).toEqual([
      ["1250", 0, 47500],
      ["2100", 47500, 0],
      ["6611", 1500, 0],
      ["6621", 0, 2500],
      ["6521", 1000, 0],
    ]);
    expect([await heldLeft(bill), await buckets(bill), await heldLeft(paid)]).toEqual([
      45000,
      { 6621: 2500 },
      0,
    ]);
  });
});

describe("FX-06 credit-note applications (§6.4, D776)", () => {
  it("releases the original invoice's U without realized when the rates match", async () => {
    await steps.saveSettings(1, "2026-07-01");
    const sale = await invoice("AR", "0.9", [
      fxLine("L1", "CONSULT", "200.00", "EXEMPT", { quantity: "5" }),
    ]);
    await unrealized(sale, "6611", 2000, "2026-07-31");
    const note = await credit(sale);
    const applied = await apply(note, sale, 20000, "2026-08-05");
    expect(await actionRows(applied.receipt.actionId)).toEqual(
      expect.arrayContaining([{ itemId: sale, hist: 18000, unrealized: 400, realized: 0 }]),
    );
    const left = [await heldLeft(sale), await buckets(sale)] as const;
    expect(left).toEqual([72000, { 6611: 1600 }]);
    expect(left[0] + (left[1][6611] ?? 0)).toBe(73600);
  });

  it("settles the D776 rounding example with a 0.05 USD credit: realized 1, H 0", async () => {
    await steps.saveSettings(1, "2026-07-01");
    const sale = await invoice("AR", "0.901", [
      fxLine("L1", "CONSULT", "0.05", "EXEMPT", { quantity: "20" }),
    ]);
    await steps.settle("AR", "C1", "USD", "2026-07-02", [[sale, 95]]);
    const note = await credit(sale);
    const applied = await apply(note, sale, 5, "2026-08-05");
    expect(await journal(applied.entry)).toEqual([
      ["1300", 5, 0],
      ["1300", 0, 4],
      ["6511", 0, 1],
    ]);
    expect(await actionRows(applied.receipt.actionId)).toEqual(
      expect.arrayContaining([
        { itemId: note, hist: 5, unrealized: 0, realized: 0 },
        { itemId: sale, hist: 4, unrealized: 0, realized: 1 },
      ]),
    );
    expect(await heldLeft(sale)).toBe(0);
  });
});
