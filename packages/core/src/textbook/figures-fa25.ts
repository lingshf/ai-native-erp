// FAMA-50 (D1149): FA-25's quoted numbers, beside figures.ts so that file stays within 250 lines.
import type { BorrowingCostsScenario } from "./borrowing-costs-types.ts";
import type { TextbookFigure } from "./types.ts";

/** FA-25: the specific and general amounts capitalised and the two totals. */
export function fa25Figures({ expected }: BorrowingCostsScenario): TextbookFigure[] {
  return [
    { key: "specificCapitalised", value: expected.specificCapitalised },
    { key: "generalCapitalised", value: expected.generalCapitalised },
    { key: "totalCapitalised", value: expected.totalCapitalised },
    { key: "totalExpensed", value: expected.totalExpensed },
  ];
}
