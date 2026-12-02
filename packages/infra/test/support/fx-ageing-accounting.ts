// FX-13a (D828): the ageing fixture of the accounting-currency balance — on the EUR ledger, a USD
// receivable from C1 booked at spot 0.91234567 on 07-01 and part settled on 07-15, a USD advance from
// C1, an EUR purchase and a USD advance to V1, then the 07-31 revaluation at closing 0.92.
import type { TradeActionReceipt } from "@erp/core/domain";
import { fxInvoice, fxLine } from "./fx-trade-fixture.ts";
import type { InventoryTestLedger } from "./inventory-ledger.ts";
import { fxRevaluationSteps } from "./fx-revaluation-steps.ts";

/** The item an advance created. */
const created = (receipt: TradeActionReceipt) =>
  receipt.changes.find((change) => change.before === null)?.after.itemId as string;

export async function postAgeingFixture(env: InventoryTestLedger) {
  const steps = fxRevaluationSteps(env);
  await steps.saveSettings(1, "2026-07-01");
  const usdInvoice = await steps.receivable("2026-07-01", "0.91234567");
  const arAdvance = await steps.advance("AR", "C1", "USD", 20_000, "2026-07-10");
  const purchase = fxInvoice("2026-07-05", [fxLine("L1", "RENT", "100.00", "V20")], {
    currency: "EUR",
  });
  const eurInvoice = (await steps.postFx(purchase)).receipt.documentId;
  await steps.rate("2026-07-15", "0.93");
  await steps.settle("AR", "C1", "USD", "2026-07-15", [[usdInvoice, 40_000]]);
  const apAdvance = await steps.advance("AP", "V1", "USD", 30_000, "2026-07-20");
  await steps.closing("2026-07-31", "0.92");
  await steps.revalue("items", "2026-07-31");
  return {
    steps,
    usdInvoice,
    arAdvance: created(arAdvance.receipt),
    eurInvoice,
    apAdvance: created(apAdvance.receipt),
  };
}
