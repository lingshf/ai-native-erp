// FX-14 §4: the hand-calculated examples E1–E12 on the FX-06 settlement ledger (EUR books, 2 dp;
// the task's CNY figures hold unchanged since only the rates matter). Each rate has its own day,
// so every item's H and every payment's P follow from the table alone: 1,000.00 USD at 7.10 is
// H 7,100.00, paid at 7.20 is P 7,200.00.
import type { TradeActionReceipt } from "@erp/core/domain";
import { fxSettlementSteps } from "./fx-settlement-steps.ts";
import { fxInvoice, fxLine } from "./fx-trade-fixture.ts";
import type { InventoryTestLedger } from "./inventory-ledger.ts";

const rateDays = {
  "7.1": "2026-07-02",
  "7.0": "2026-07-03",
  "7.3": "2026-07-04",
  "7.2": "2026-07-20",
};
type Rate = keyof typeof rateDays;
type Side = "AR" | "AP";
const party = (side: Side) => (side === "AR" ? "C1" : "V1");
const later = "2026-07-21";

const created = (receipt: TradeActionReceipt) =>
  receipt.changes.find((change) => change.before === null)?.after.itemId as string;

/** The example builders on `env`'s ledger; settings version 1 and the four rates come first. */
export function fxRealizedExamples(env: InventoryTestLedger) {
  const steps = fxSettlementSteps(env);
  async function setUp() {
    await steps.saveSettings(1, "2026-07-01");
    for (const [rate, day] of Object.entries(rateDays)) await steps.rate(day, rate);
  }
  /** A USD invoice of `side` booked at `rate`; AR sells CONSULT to C1, AP buys RENT from V1. */
  async function invoice(side: Side, rate: Rate, amount = "1000.00") {
    const line = fxLine("L1", side === "AR" ? "CONSULT" : "RENT", amount, "EXEMPT");
    const options = side === "AR" ? { side, party: "C1" } : {};
    return (await steps.postFx(fxInvoice(rateDays[rate], [line], options))).receipt.documentId;
  }
  /** A 1,000.00 USD advance of `side` booked at `rate`. */
  const advance = async (side: Side, rate: Rate) =>
    created((await steps.advance(side, party(side), "USD", 100000, rateDays[rate])).receipt);
  /** Pays `picks` in full on `rate`'s day. */
  const settle = (side: Side, rate: Rate, picks: [itemId: string, gross: number][]) =>
    steps.settle(side, party(side), "USD", rateDays[rate], picks);
  const apply = (sourceId: string, targetId: string) =>
    steps.apply(sourceId, targetId, 100000, rateDays["7.2"]);
  const reverse = (sourceId: string, itemIds: string[]) => steps.reverse(sourceId, itemIds, later);

  /** Settles one invoice of `side` booked at 7.10 and paid at `paid`. */
  async function paidInvoice(side: Side, paid: Rate) {
    const amount = side === "AR" ? 100000 : 50000;
    const id = await invoice(side, "7.1", side === "AR" ? "1000.00" : "500.00");
    return { id, ...(await settle(side, paid, [[id, amount]])) };
  }
  /** E11: a 7.00 credit note for a 7.00 invoice of C1, applied to another of its 7.10 invoices. */
  async function creditNetting() {
    const credited = await invoice("AR", "7.0");
    const day = rateDays["7.2"];
    const note = await steps.act({
      ...{ company: "DEFAULT", actionId: crypto.randomUUID(), kind: "credit" as const },
      ...{ accountingDate: day, documentDate: day, taxDate: day, invoiceId: credited },
      revision: (await steps.current(credited)).revision,
      lines: [{ sourceLineId: "L1", quantity: "1" }],
    });
    const [noteId, sale] = [created(note.receipt), await invoice("AR", "7.1")];
    return { ids: [noteId, sale], ...(await apply(noteId, sale)) };
  }
  /** E6 / E9: a 7.00 advance of `side` applied to its 7.10 invoice. */
  async function advanceNetting(side: Side) {
    const ids = [await advance(side, "7.0"), await invoice(side, "7.1")] as const;
    return { ids: [...ids], ...(await apply(...ids)) };
  }

  return {
    steps,
    setUp,
    E1: () => paidInvoice("AR", "7.2"),
    E2: () => paidInvoice("AR", "7.0"),
    E3: () => paidInvoice("AP", "7.2"),
    E4: () => paidInvoice("AP", "7.0"),
    E5: async () => {
      const [a, b] = [await invoice("AR", "7.1"), await invoice("AR", "7.3")];
      const paid = await settle("AR", "7.2", [
        [a, 100000],
        [b, 100000],
      ]);
      return { ids: [a, b], ...paid };
    },
    E6: () => advanceNetting("AR"),
    E9: () => advanceNetting("AP"),
    E11: creditNetting,
    /** Reverses settlement `paid` of item `id` (E7 of E1, E8 of E3). */
    reverseSettlement: (paid: { id: string; command: { paymentId: string } }) =>
      reverse(paid.command.paymentId, [paid.id]),
    /** Reverses netting `applied` of `ids` (E10 of E9, E12 of E11). */
    reverseNetting: (applied: { ids: string[]; receipt: TradeActionReceipt }) =>
      reverse(applied.receipt.actionId, applied.ids),
    /** An unapplied 7.00 AR advance and its cancellation. */
    cancelledAdvance: async () => steps.cancel(await advance("AR", "7.0"), later),
  };
}
