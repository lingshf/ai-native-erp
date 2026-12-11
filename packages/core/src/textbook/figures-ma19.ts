// FAMA-47 (D1136): MA-19's quoted numbers, beside figures.ts so that file stays within 250 lines.
import type { CashBudgetScenario } from "./cash-budget-types.ts";
import type { TextbookFigure } from "./types.ts";

/** MA-19: the year's borrowing and interest, and the cash it ends with. */
export function ma19Figures({ expected }: CashBudgetScenario): TextbookFigure[] {
  return [
    { key: "borrowed", value: expected.totals.borrowed },
    { key: "interest", value: expected.totals.interest },
    { key: "endingCash", value: expected.endingCash },
  ];
}
