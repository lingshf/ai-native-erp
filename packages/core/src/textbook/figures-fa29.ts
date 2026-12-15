// FAMA-58 (D1217): FA-29's quoted numbers, beside figures.ts so that file stays within 250 lines.
import type { ShareBasedPaymentScenario } from "./share-based-payment-types.ts";
import type { TextbookFigure } from "./types.ts";

/** FA-29: the last year's expense, the total cost and the share premium the ✦ demo answer quotes. */
export function fa29Figures({ expected }: ShareBasedPaymentScenario): TextbookFigure[] {
  return [
    { key: "lastExpense", value: expected.years.at(-1)?.expense ?? "0.00" },
    { key: "totalExpense", value: expected.totalExpense },
    { key: "premium", value: expected.exercise?.premium ?? "0.00" },
  ];
}
